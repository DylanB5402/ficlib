import { defineMiddleware } from 'astro:middleware';
import { db } from './lib/server/db';

export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.db = db;

  if (context.routePattern === '/' ||
      (context.routePattern === '/_actions/[...path]' && context.url.pathname === '/_actions/auth.login')) {
    return next();
  }

  const userId = await context.session?.get('userId');
  if (typeof userId !== 'number') {
    return context.redirect('/');
  }

  return next();
});
