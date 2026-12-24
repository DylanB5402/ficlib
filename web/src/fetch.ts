import { astro } from 'astro/hono';
import { createApp } from './hono/app';
import { db } from './lib/server/db';
import { storage } from './lib/server/storage';

const app = createApp(db, storage);

app.use(astro());

export default app;
