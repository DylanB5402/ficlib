import { createFactory } from 'hono/factory';

export type Env = {
  // Bindings / Variables land here as auth and db are added.
};

export const factory = createFactory<Env>();

/** Shared helper for method files under `src/api/**`. */
export const createRoute = factory.createHandlers;
