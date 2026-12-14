import { astro } from 'astro/hono';
import { createApp } from './hono/app';
import { db } from './lib/server/db';

const app = createApp(db);

app.use(astro());

export default app;
