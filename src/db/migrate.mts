import { createDatabase, runMigrations } from "./client";

const { db, client } = createDatabase(
  process.env.DATABASE_URL ?? "file:cliptrack.db",
  process.env.DATABASE_AUTH_TOKEN,
);

await runMigrations(db);
client.close();
console.log("Database is up to date.");
