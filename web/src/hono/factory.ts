import { createFactory } from 'hono/factory';

export type Env = {
  // Bindings and variables can be added here as needed.
};

export const factory = createFactory<Env>();
export const createRoute = factory.createHandlers;
