import { createClient } from '@libsql/client/node';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema.js';

export function createDb(options: { url: string; authToken?: string }) {
  const client = createClient(options);
  return drizzle({ client, schema });
}

export type Database = ReturnType<typeof createDb>;
