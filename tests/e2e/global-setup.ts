import { execSync } from "node:child_process";

// Svježa test baza (dvaput_test) prije svakog pokretanja
export default function globalSetup() {
  execSync("node scripts/test-db.mjs", { stdio: "inherit" });
}
