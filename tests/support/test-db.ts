// Testovi nikad ne diraju dev bazu: koriste zasebnu bazu dvaput_test na istom (embedded) Postgresu.
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://dvaput:dvaput@localhost:5433/dvaput_test?schema=public";
