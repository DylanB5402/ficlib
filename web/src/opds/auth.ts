import { basicAuth } from 'hono/basic-auth';
import { verifyCredentials } from '../lib/server/auth';
import { db } from '../lib/server/db';

export const opdsAuth = basicAuth({
  realm: 'ficlib',
  verifyUser: async (username, password) => Boolean(await verifyCredentials(db, username, password)),
});
