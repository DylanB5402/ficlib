import { createClients } from './clients.ts';
import { processNextJob } from './process-job.ts';
import { createWorkerWebSocket } from './websocket.ts';
import { failExpiredJobs } from '@fic/db';

const token = process.env.WORKER_WS_TOKEN;
if (!token) {
  throw new Error('WORKER_WS_TOKEN is required');
}
const port = Number(process.env.WORKER_WS_PORT ?? '8788');
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('WORKER_WS_PORT must be a valid port');
}

const { db, storage } = createClients();
let running = false;
let wakePending = false;
let paused = false;
let stopping = false;
let active: Promise<void> = Promise.resolve();

async function drainJobs() {
  try {
    do {
      wakePending = false;
      await failExpiredJobs(db);
      while (!stopping && !paused) {
        const result = await processNextJob(db, storage);
        if (result.status === 'idle') {
          break;
        }
        if (result.status === 'completed') {
          console.log(`Job ${result.jobId} completed.`);
        } else {
          console.error(`Job ${result.jobId} failed: ${result.message}`);
          if (result.rateLimited) {
            paused = true;
            console.error('FicHub rate limit reached; worker paused. Respect Retry-After before restarting.');
          }
        }
      }
    } while (wakePending && !stopping && !paused);
  } catch (error) {
    console.error('Unable to process jobs:', error);
  } finally {
    running = false;
  }
}

function wake() {
  if (stopping || paused) {
    return;
  }
  wakePending = true;
  if (!running) {
    running = true;
    active = drainJobs();
  }
}

const { server, sockets } = createWorkerWebSocket({ token, onWake: wake });
server.on('error', (error) => {
  console.error('Worker WebSocket server failed:', error);
  process.exitCode = 1;
  void shutdown();
});
server.listen(port, '0.0.0.0', () => {
  console.log(`Worker listening on port ${port}.`);
  wake();
});

async function shutdown() {
  if (stopping) {
    return;
  }
  stopping = true;
  for (const socket of sockets.clients) {
    socket.terminate();
  }
  sockets.close();
  server.close();
  await active;
  db.$client.close();
}

process.on('SIGINT', () => { void shutdown(); });
process.on('SIGTERM', () => { void shutdown(); });
