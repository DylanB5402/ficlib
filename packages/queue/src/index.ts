export const FIC_DOWNLOAD_QUEUE = 'fic-downloads';

export interface FicDownloadJob {
  sourceUrl: string;
  /** A UUID generated when the job is created and retained on retry. */
  requestId: string;
}

export function valkeyConnection(url: string) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'redis:' && parsed.protocol !== 'rediss:') {
    throw new Error('VALKEY_URL must use redis:// or rediss://');
  }
  const db = parsed.pathname === '/' || parsed.pathname === '' ? 0 : Number(parsed.pathname.slice(1));
  if (!Number.isSafeInteger(db) || db < 0) {
    throw new Error('VALKEY_URL contains an invalid database number');
  }
  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 6379,
    db,
    ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
    ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
    ...(parsed.protocol === 'rediss:' ? { tls: {} } : {}),
  };
}
