// Priprema test bazu (dvaput_test): kreira je ako ne postoji, sinhronizuje šemu i puni demo podacima.
// Dev baza (dvaput) se ne dira. Treba da radi `npm run db`.
import { execSync } from "node:child_process";
import pg from "pg";

const url = process.env.TEST_DATABASE_URL ?? "postgresql://dvaput:dvaput@localhost:5433/dvaput_test?schema=public";
const dbName = new URL(url).pathname.slice(1);
if (!dbName.endsWith("_test")) throw new Error(`Test baza mora završavati na _test (dobio: ${dbName})`);

const admin = new pg.Client({ connectionString: url.replace(`/${dbName}`, "/postgres").replace(/\?.*$/, "") });
try {
  await admin.connect();
} catch (e) {
  console.error("❌ Postgres ne radi na", new URL(url).host, "— pokreni `npm run db` u drugom terminalu.");
  throw e;
}
const { rowCount } = await admin.query("select 1 from pg_database where datname = $1", [dbName]);
const enc = await admin.query("select pg_encoding_to_char(encoding) e from pg_database where datname = $1", [dbName]);
// Test baza mora biti UTF8 kao produkcija; staru SQL_ASCII bazu pravimo ispočetka
if (rowCount && enc.rows[0].e !== "UTF8") await admin.query(`drop database "${dbName}" with (force)`);
if (!rowCount || enc.rows[0].e !== "UTF8") await admin.query(`create database "${dbName}" encoding 'UTF8' template template0`);
await admin.end();

const env = { ...process.env, DATABASE_URL: url };
execSync("npx prisma db push --skip-generate --accept-data-loss", { env, stdio: "inherit" });
execSync("npx tsx prisma/seed.ts", { env, stdio: "inherit" });
