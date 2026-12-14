import { ActionError, defineAction } from 'astro:actions';
import type { ActionAPIContext } from 'astro:actions';
import { z } from 'astro/zod';
import { verifyCredentials } from '../../lib/server/auth';
import { db } from '../../lib/server/db';

const loginInput = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export async function loginHandler({ username, password }: z.infer<typeof loginInput>, context: ActionAPIContext) {
    const user = await verifyCredentials(db, username, password);

    if (!user) {
      throw new ActionError({
        code: 'UNAUTHORIZED',
        message: 'Invalid username or password.',
      });
    }
    if (!context.session) {
      throw new ActionError({ code: 'INTERNAL_SERVER_ERROR', message: 'Sessions are unavailable.' });
    }

    await context.session.regenerate();
    context.session.set('userId', user.id);
    return { success: true };
}

export const login = defineAction({
  accept: 'form',
  input: loginInput,
  handler: loginHandler,
});

