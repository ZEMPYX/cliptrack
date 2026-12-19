import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import path from "node:path";
import * as schema from "./schema";

export type Database = ReturnType<typeof createDatabase>["db"];

/**
 * Creates a database connection. Locally this is a SQLite file; in production
 * point DATABASE_URL at a hosted libSQL/Turso database and nothing else changes.
 */
export function createDatabase(url: string, authToken?: string) {
  const client: Client = createClient({ url, authToken });
  const db = drizzle(client, { schema });
  return { client, db };
}

export async function runMigrations(db: Database) {
  await migrate(db, { migrationsFolder: path.join(process.cwd(), "drizzle") });
}
