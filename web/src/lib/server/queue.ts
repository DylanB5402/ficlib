import { createFicDownloadQueue } from './fic-queue';

const url = process.env.VALKEY_URL;
if (!url) {
  throw new Error('VALKEY_URL is required');
}

export const ficDownloadQueue = createFicDownloadQueue(url);
