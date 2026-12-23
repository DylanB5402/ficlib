import type { Database } from '@fic/db';
import type { Storage } from '@fic/storage';
import type { FicDownloadJob } from '@fic/queue';
import type { Queue } from 'bullmq';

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
      ficDownloadQueue: Queue<FicDownloadJob>;
    }
  }
}

export {};
