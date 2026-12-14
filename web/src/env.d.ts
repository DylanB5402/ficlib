import type { Database } from '@fic/db';

declare global {
  namespace App {
    interface Locals {
      db: Database;
    }
  }
}

export {};
