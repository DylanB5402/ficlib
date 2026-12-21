const fichubUrl = 'https://fichub.net';

export class FicHubRequestError extends Error {
  readonly status: number;
  readonly retryAfter: string | null;

  constructor(status: number, retryAfter: string | null) {
    super(`FicHub request failed (HTTP ${status})${retryAfter ? `; Retry-After: ${retryAfter}` : ''}`);
    this.name = 'FicHubRequestError';
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

export async function downloadFic(sourceUrl: string) {
  const contact = process.env.FICHUB_CONTACT?.trim();
  if (!contact) {
    throw new Error('FICHUB_CONTACT is required');
  }
  const headers = { 'User-Agent': `ficlib/0.0.1 (+${contact})` };

  const exportUrl = new URL('/api/v0/epub', fichubUrl);
  exportUrl.searchParams.set('q', sourceUrl);
  const response = await fetch(exportUrl, { headers, redirect: 'error' });
  if (!response.ok) {
    throw new FicHubRequestError(response.status, response.headers.get('retry-after'));
  }

  const result: unknown = await response.json();
  if (!result || typeof result !== 'object') {
    throw new Error('Invalid FicHub response');
  }

  const data = result as { err?: unknown; epub_url?: unknown; urls?: { epub?: unknown }; meta?: { title?: unknown; author?: unknown; description?: unknown } };
  if (data.err !== 0) {
    throw new Error('FicHub could not export this story');
  }

  const epubPath = data.urls?.epub ?? data.epub_url;
  if (typeof epubPath !== 'string' || !epubPath) {
    throw new Error('FicHub did not return an EPUB URL');
  }

  const epubUrl = new URL(epubPath, fichubUrl);
  if (epubUrl.origin !== fichubUrl) {
    throw new Error('FicHub returned an unexpected EPUB URL');
  }

  const epubResponse = await fetch(epubUrl, { headers, redirect: 'error' });
  if (!epubResponse.ok) {
    throw new FicHubRequestError(epubResponse.status, epubResponse.headers.get('retry-after'));
  }

  return {
    epub: new Uint8Array(await epubResponse.arrayBuffer()),
    title: typeof data.meta?.title === 'string' ? data.meta.title : null,
    author: typeof data.meta?.author === 'string' ? data.meta.author : null,
    description: typeof data.meta?.description === 'string' ? data.meta.description : null,
  };
}
