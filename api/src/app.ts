import healthzGet from './api/healthz/get';
import { factory } from './factory';

const app = factory.createApp().get('/healthz', ...healthzGet);

export default app;
export type AppType = typeof app;
