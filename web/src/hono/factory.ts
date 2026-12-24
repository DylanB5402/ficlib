import { createFactory } from 'hono/factory';
import type { Database } from '@fic/db';
import type { Storage } from '@fic/storage';

export type Env = {
  Variables: {
    db: Database;
    storage: Storage;
  };
};

export const factory = createFactory<Env>();
export const createRoute = factory.createHandlers;
