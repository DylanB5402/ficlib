import type { ActionAPIContext } from 'astro:actions';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { enqueueHandler } from './enqueue';

const add = vi.fn();
const get = vi.fn();
const context = { locals: { ficDownloadQueue: { add } }, session: { get } } as unknown as ActionAPIContext;

beforeEach(() => {
  vi.resetAllMocks();
  get.mockResolvedValue(1);
});

describe('enqueueHandler', () => {
  it('adds a fic download and returns its job ID', async () => {
    add.mockImplementation(async (_name, data) => ({ data }));

    const result = await enqueueHandler({ sourceUrl: 'https://example.com/story' }, context);

    expect(result.jobId).toEqual(expect.any(String));
    expect(add).toHaveBeenCalledWith('download', {
      sourceUrl: 'https://example.com/story', requestId: result.jobId,
    }, { jobId: result.jobId, attempts: 1 });
  });

  it('rejects unauthenticated requests without adding a job', async () => {
    get.mockResolvedValue(undefined);

    await expect(enqueueHandler({ sourceUrl: 'https://example.com/story' }, context))
      .rejects.toMatchObject({ code: 'UNAUTHORIZED' });
    expect(add).not.toHaveBeenCalled();
  });

  it('reports queue failures', async () => {
    add.mockRejectedValue(new Error('unavailable'));
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(enqueueHandler({ sourceUrl: 'https://example.com/story' }, context))
      .rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
    log.mockRestore();
  });
});
