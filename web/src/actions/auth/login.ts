import { ActionError, defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { getUserByUsername } from '@fic/db';
import { verify } from '@node-rs/argon2';
import { db } from '../../lib/server/db';

export const login = defineAction({
  accept: 'form',
  input: z.object({
    username: z.string().min(1),
    password: z.string().min(1),
  }),
  handler: async ({ username, password }, context) => {
    const user = await getUserByUsername(db, username);
    
    if (!user || !(await verify(user.passwordHash, password))) {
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
  },
});
