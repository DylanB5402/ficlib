import { createFactory } from 'hono/factory';
import type { Database } from '@fic/db';

export type Env = {
  Variables: {
    db: Database;
  };
};

export const factory = createFactory<Env>();
export const createRoute = factory.createHandlers;
