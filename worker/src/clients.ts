import { createDb } from '@fic/db';
import type { Database } from '@fic/db';
import { createStorage } from '@fic/storage';
import type { Storage } from '@fic/storage';

export function createClients(): { db: Database; storage: Storage } {
  const url = process.env.TURSO_DATABASE_URL;
  const endpoint = process.env.R2_ENDPOINT;
  const bucket = process.env.R2_BUCKET_NAME;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!url || !endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error('TURSO_DATABASE_URL and R2 configuration are required');
  }

  return {
    db: createDb({
      url,
      ...(process.env.TURSO_AUTH_TOKEN ? { authToken: process.env.TURSO_AUTH_TOKEN } : {}),
    }),
    storage: createStorage({ endpoint, bucket, accessKeyId, secretAccessKey }),
  };
}
