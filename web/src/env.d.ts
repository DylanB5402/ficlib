import type { Database } from '@fic/db';

declare module 'hono' {
  interface ContextVariableMap {
    db: Database;
  }
}

declare global {
  namespace App {
    interface Locals {
      db: Database;
    }
  }
}

export {};
