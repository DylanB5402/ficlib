import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { FIC_DOWNLOAD_QUEUE, valkeyConnection } from '@fic/queue';
import type { FicDownloadJob } from '@fic/queue';
import { createClients } from './clients.ts';
import { FicHubRequestError } from './fichub.ts';
import { processFicDownload } from './process-job.ts';

const valkeyUrl = process.env.VALKEY_URL;
if (!valkeyUrl) {
  throw new Error('VALKEY_URL is required');
}
if (!process.env.FICHUB_CONTACT?.trim()) {
  throw new Error('FICHUB_CONTACT is required');
}

const connection = new Redis({ ...valkeyConnection(valkeyUrl), maxRetriesPerRequest: null });
connection.on('error', (error) => console.error('Valkey connection error:', error));
const { db, storage } = createClients();
const queue = new Queue(FIC_DOWNLOAD_QUEUE, { connection });

function retryAfterMs(header: string | null): number | undefined {
  if (!header) {
    return undefined;
  }
  if (/^\d+$/.test(header.trim())) {
    return Math.max(1, Number(header.trim()) * 1000);
  }
  const timestamp = Date.parse(header);
  return Number.isNaN(timestamp) ? undefined : Math.max(1, timestamp - Date.now());
}

// This queue-wide setting also prevents overlapping requests during worker rollouts.
await queue.setGlobalConcurrency(1);

const worker = new Worker<FicDownloadJob>(FIC_DOWNLOAD_QUEUE, async (job) => {
  try {
    return await processFicDownload(job.data, db, storage);
  } catch (error) {
    if (error instanceof FicHubRequestError && error.status === 429) {
      const delay = retryAfterMs(error.retryAfter);
      if (delay === undefined || !Number.isSafeInteger(delay)) {
        await queue.pause();
        console.error('FicHub rate-limited requests without a usable Retry-After; queue paused.');
      } else {
        await worker.rateLimit(delay);
      }
    }
    // Ordinary failures, including 429, stay failed for manual retry.
    throw error;
  }
}, { connection, concurrency: 1, limiter: { max: 1, duration: 1000 } });

worker.on('completed', (job) => console.log(`Job ${job.id} completed.`));
worker.on('failed', (job, error) => console.error(`Job ${job?.id ?? 'unknown'} failed:`, error));
worker.on('error', (error) => console.error('Worker error:', error));

let stopping = false;
async function shutdown() {
  if (stopping) {
    return;
  }
  stopping = true;
  await worker.close();
  await queue.close();
  await connection.quit();
  db.$client.close();
}

process.on('SIGINT', () => { void shutdown(); });
process.on('SIGTERM', () => { void shutdown(); });
