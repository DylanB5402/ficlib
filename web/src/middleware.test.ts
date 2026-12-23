import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { APIContext, MiddlewareNext } from 'astro';

const mocks = vi.hoisted(() => ({ getActionContext: vi.fn() }));
vi.mock('astro:actions', () => ({ getActionContext: mocks.getActionContext }));
vi.mock('astro:middleware', () => ({ defineMiddleware: (handler: unknown) => handler }));
vi.mock('./lib/server/db', () => ({ db: {} }));
vi.mock('./lib/server/storage', () => ({ storage: {} }));
vi.mock('./lib/server/queue', () => ({ ficDownloadQueue: {} }));

import { onRequest } from './middleware';

const next = vi.fn<MiddlewareNext>().mockResolvedValue(new Response('page'));
const redirect = vi.fn((path: string, status = 302) => new Response(null, { status, headers: { location: path } }));
const context = {
  locals: {},
  routePattern: '/library',
  url: new URL('https://example.com/library'),
  session: { get: vi.fn().mockResolvedValue(1) },
  redirect,
} as unknown as APIContext;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getActionContext.mockReturnValue({ action: undefined });
});

describe('logout form handling', () => {
  it('redirects successful logout to the home page', async () => {
    const handler = vi.fn().mockResolvedValue({ data: { success: true }, error: undefined });
    mocks.getActionContext.mockReturnValue({ action: { name: 'auth.logout', calledFrom: 'form', handler } });

    const response = await onRequest(context, next);

    if (!response) throw new Error('Expected a redirect response');
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/');
    expect(handler).toHaveBeenCalledOnce();
    expect(next).not.toHaveBeenCalled();
  });

  it('makes a failed logout result available to the page', async () => {
    const result = { data: undefined, error: { message: 'failed' } };
    const setActionResult = vi.fn();
    const serializeActionResult = vi.fn().mockReturnValue('serialized');
    mocks.getActionContext.mockReturnValue({
      action: { name: 'auth.logout', calledFrom: 'form', handler: vi.fn().mockResolvedValue(result) },
      setActionResult,
      serializeActionResult,
    });

    await onRequest(context, next);

    expect(serializeActionResult).toHaveBeenCalledWith(result);
    expect(setActionResult).toHaveBeenCalledWith('auth.logout', 'serialized');
    expect(next).toHaveBeenCalledOnce();
  });

  it('leaves other actions to Astro', async () => {
    const handler = vi.fn();
    mocks.getActionContext.mockReturnValue({ action: { name: 'auth.login', calledFrom: 'form', handler } });

    await onRequest(context, next);

    expect(handler).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledOnce();
  });
});
