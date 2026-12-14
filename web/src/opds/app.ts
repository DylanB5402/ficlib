import { factory } from '../hono/factory';
import { opdsAuth } from './auth';

export const opds = factory.createApp().use('*', opdsAuth);
