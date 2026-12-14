import { ActionError, defineAction } from 'astro:actions';
import type { ActionAPIContext } from 'astro:actions';

export async function logoutHandler(_input: unknown, context: ActionAPIContext) {
  if (!context.session) {
    throw new ActionError({ code: 'INTERNAL_SERVER_ERROR', message: 'Sessions are unavailable.' });
  }

  context.session.destroy();
  return { success: true };
}

export const logout = defineAction({
  accept: 'form',
  handler: logoutHandler,
});
