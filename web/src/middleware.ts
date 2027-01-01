import { defineMiddleware } from 'astro:middleware';
import { getActionContext } from 'astro:actions';
import { db } from './lib/server/db';
import { storage } from './lib/server/storage';
import { ficDownloadQueue } from './lib/server/queue';

export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.db = db;
  context.locals.storage = storage;
  context.locals.ficDownloadQueue = ficDownloadQueue;

  const { action, setActionResult, serializeActionResult } = getActionContext(context);
  if (action?.calledFrom === 'form' && action.name === 'auth.logout') {
    const result = await action.handler();
    if (!result.error) return context.redirect('/', 303);

    setActionResult(action.name, serializeActionResult(result));
  }

  if (context.routePattern === '/' || context.routePattern === '/healthz' ||
      (context.routePattern === '/_actions/[...path]' && context.url.pathname === '/_actions/auth.login')) {
    return next();
  }

  const userId = await context.session?.get('userId');
  if (typeof userId !== 'number') {
    return context.redirect('/');
  }

  return next();
});
