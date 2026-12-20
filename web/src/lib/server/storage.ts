import { createStorage } from '@fic/storage';

const endpoint = process.env.R2_ENDPOINT;
const bucket = process.env.R2_BUCKET_NAME;
const accessKeyId = process.env.R2_ACCESS_KEY_ID;
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
  throw new Error('R2_ENDPOINT, R2_BUCKET_NAME, R2_ACCESS_KEY_ID, and R2_SECRET_ACCESS_KEY are required');
}

try {
  const url = new URL(endpoint);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Unsupported protocol');
} catch {
  throw new Error('R2_ENDPOINT must be a valid HTTP(S) URL; replace <account-id> with your Cloudflare account ID.');
}

export const storage = createStorage({ endpoint, bucket, accessKeyId, secretAccessKey });
