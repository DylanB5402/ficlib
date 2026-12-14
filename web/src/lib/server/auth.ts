import { getUserByUsername, type Database } from '@fic/db';
import { verify } from '@node-rs/argon2';

export async function verifyCredentials(db: Database, username: string, password: string) {
  const user = await getUserByUsername(db, username);
  if (!user || !(await verify(user.passwordHash, password))) return null;
  return user;
}
