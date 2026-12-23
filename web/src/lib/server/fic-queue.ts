import { randomUUID } from 'node:crypto';
import { Queue } from 'bullmq';
import { Redis } from 'ioredis';
import { FIC_DOWNLOAD_QUEUE, valkeyConnection } from '@fic/queue';
import type { FicDownloadJob } from '@fic/queue';

export function createFicDownloadQueue(url: string): Queue<FicDownloadJob> {
  const connection = new Redis({
    ...valkeyConnection(url),
    connectTimeout: 3000,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: false,
  });
  connection.on('error', (error) => console.error('Valkey connection error:', error));
  const queue = new Queue<FicDownloadJob>(FIC_DOWNLOAD_QUEUE, { connection, skipWaitingForReady: true });
  queue.on('error', (error) => console.error('Fic download queue error:', error));
  return queue;
}

export async function enqueueFicDownload(queue: Queue<FicDownloadJob>, sourceUrl: string) {
  const requestId = randomUUID();
  return queue.add('download', { sourceUrl, requestId }, { jobId: requestId, attempts: 1 });
}
