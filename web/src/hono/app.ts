import healthzGet from './api/healthz/get';
import { factory } from './factory';
import { opds } from '../opds/app';

const app = factory.createApp()
  .get('/healthz', ...healthzGet)
  .route('/opds', opds);

export default app;
export type AppType = typeof app;
