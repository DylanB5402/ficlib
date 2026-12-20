import type { Database } from '@fic/db';
import type { Storage } from '@fic/storage';

declare module 'hono' {
  interface ContextVariableMap {
    db: Database;
  }
}

declare global {
  namespace App {
    interface Locals {
      db: Database;
      storage: Storage;
    }
  }
}

export {};
