import { eq } from 'drizzle-orm';
import type { Database } from '../client.js';
import { users } from '../schema.js';

export async function getUserByUsername(db: Database, username: string) {
  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
  return user;
}
