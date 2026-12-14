import { basicAuth } from 'hono/basic-auth';
import { verifyCredentials } from '../lib/server/auth';

export const opdsAuth = basicAuth({
  realm: 'ficlib',
  verifyUser: async (username, password, context) => {
    const db = context.get('db');
    return Boolean(await verifyCredentials(db, username, password));
  },
});
