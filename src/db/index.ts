import "server-only";
import { createDatabase, type Database } from "./client";

const globalForDb = globalThis as unknown as { cliptrackDb?: Database };

// Reuse one connection across hot reloads in development.
export const db: Database =
  globalForDb.cliptrackDb ??
  createDatabase(
    process.env.DATABASE_URL ?? "file:cliptrack.db",
    process.env.DATABASE_AUTH_TOKEN,
  ).db;

if (process.env.NODE_ENV !== "production") globalForDb.cliptrackDb = db;
