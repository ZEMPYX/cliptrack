import { rmSync } from "node:fs";

/** Where the integration tests keep their throwaway SQLite files (git-ignored). */
export const TEST_DB_DIR = ".test-dbs";

/**
 * Deletes the test databases. Runs before the tests start and again after they finish.
 * Windows keeps a database file locked until the test process exits, so deleting it from
 * inside a test can fail there; whatever is left is cleared at the start of the next run.
 */
function clean() {
  try {
    rmSync(TEST_DB_DIR, { recursive: true, force: true });
  } catch {
    // Still locked (Windows). Harmless: the next run deletes it first.
  }
}

export const setup = clean;
export const teardown = clean;
