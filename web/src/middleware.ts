import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware(async (context, next) => {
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
