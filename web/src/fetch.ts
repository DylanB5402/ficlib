import { astro } from 'astro/hono';
import app from './hono/app';

app.use(astro());

export default app;
