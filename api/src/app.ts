import { Hono } from 'hono';
import { health } from './routes/health';

const app = new Hono()
  .route('/', health);

export default app;
export type AppType = typeof app;
