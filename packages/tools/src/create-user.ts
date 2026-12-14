import { createInterface, emitKeypressEvents } from 'node:readline';
import { stdin, stdout } from 'node:process';
import { createDb, createUser } from '@fic/db';
import { hash } from '@node-rs/argon2';

const ARGON2ID = 2;

async function promptUsername(): Promise<string> {
  const readline = createInterface({ input: stdin, output: stdout });
  try {
    return await new Promise((resolve) => readline.question('Username: ', resolve));
  } finally {
    readline.close();
  }
}

async function promptPassword(): Promise<string> {
  if (!stdin.isTTY) throw new Error('An interactive terminal is required.');
  stdout.write('Password: ');
  emitKeypressEvents(stdin);
  stdin.setRawMode(true);
  stdin.resume();
  return new Promise((resolve, reject) => {
    let password = '';
    const onKey = (str: string, key: { name?: string; ctrl?: boolean }) => {
      if (key.ctrl && key.name === 'c') return finish(new Error('Cancelled.'));
      if (key.name === 'return' || key.name === 'enter') return finish();
      if (key.name === 'backspace') password = password.slice(0, -1);
      else if (!key.ctrl && str && !/[\x00-\x1f\x7f]/.test(str)) password += str;
    };
    function finish(error?: Error) {
      stdin.off('keypress', onKey);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write('\n');
      if (error) reject(error);
      else resolve(password);
    }
    stdin.on('keypress', onKey);
  });
}

async function main() {
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) throw new Error('TURSO_DATABASE_URL is required.');
  if (!stdin.isTTY) throw new Error('An interactive terminal is required.');
  const username = (await promptUsername()).trim();
  if (!username) throw new Error('Username cannot be empty.');
  const password = await promptPassword();
  if (!password) throw new Error('Password cannot be empty.');
  const passwordHash = await hash(password, { algorithm: ARGON2ID });
  const db = createDb({ url, ...(process.env.TURSO_AUTH_TOKEN ? { authToken: process.env.TURSO_AUTH_TOKEN } : {}) });
  try {
    await createUser(db, username, passwordHash);
  } finally {
    db.$client.close();
  }
  console.log('User created.');
}

main().catch((error: unknown) => {
  console.error('Could not create user:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
