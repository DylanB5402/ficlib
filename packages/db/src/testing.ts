import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { createDb } from './client.js';

/** Create an isolated database with the same migrations used by the application. */
export async function createTestDb() {
  const db = createDb({ url: ':memory:' });
  try {
    await migrate(db, { migrationsFolder: fileURLToPath(new URL('../migrations', import.meta.url)) });
    return db;
  } catch (error) {
    db.$client.close();
    throw error;
  }
}
