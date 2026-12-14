import { ActionError, defineAction } from 'astro:actions';

export const logout = defineAction({
  accept: 'form',
  handler: async (_input, context) => {
    if (!context.session) {
      throw new ActionError({ code: 'INTERNAL_SERVER_ERROR', message: 'Sessions are unavailable.' });
    }

    context.session.destroy();
    return { success: true };
  },
});
