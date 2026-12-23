import { ActionError, defineAction } from 'astro:actions';
import type { ActionAPIContext } from 'astro:actions';
import { z } from 'astro/zod';
import { enqueueFicDownload } from '../../lib/server/fic-queue';

const enqueueInput = z.object({
  sourceUrl: z.url({ protocol: /^https?$/ }),
});

export async function enqueueHandler({ sourceUrl }: z.infer<typeof enqueueInput>, context: ActionAPIContext) {
  const userId = await context.session?.get('userId');
  if (typeof userId !== 'number') {
    throw new ActionError({ code: 'UNAUTHORIZED', message: 'Please sign in to add a fic.' });
  }

  try {
    const job = await enqueueFicDownload(context.locals.ficDownloadQueue, sourceUrl);
    return { jobId: job.data.requestId };
  } catch (error) {
    console.error('Failed to enqueue fic download:', error);
    throw new ActionError({ code: 'SERVICE_UNAVAILABLE', message: 'Unable to queue the fic. Please try again.' });
  }
}

export const enqueue = defineAction({
  accept: 'form',
  input: enqueueInput,
  handler: enqueueHandler,
});
