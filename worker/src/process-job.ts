import { randomUUID } from 'node:crypto';
import { claimNextJob, completeJob, failJob, renewJobLease } from '@fic/db';
import type { Database } from '@fic/db';
import type { Storage } from '@fic/storage';
import { downloadFic, FicHubRequestError } from './fichub.ts';

const LEASE_SECONDS = 120;

/** Process one pending job. The caller is responsible for serializing FicHub requests. */
export async function processNextJob(db: Database, storage: Storage) {
  const token = randomUUID();
  const job = await claimNextJob(db, token, LEASE_SECONDS);
  if (!job) {
    return { status: 'idle' as const };
  }

  let claimLost = false;
  let renewal: Promise<void> = Promise.resolve();
  const timer = setInterval(() => {
    renewal = renewal.then(async () => {
      if (claimLost) {
        return;
      }
      try {
        claimLost = !(await renewJobLease(db, job.id, token, LEASE_SECONDS));
      } catch (error) {
        claimLost = true;
        console.error('Failed to renew job lease:', job.id, error);
      }
    });
  }, LEASE_SECONDS * 1000 / 3);

  try {
    const fic = await downloadFic(job.sourceUrl);
    await renewal;
    if (claimLost) {
      throw new Error('Job claim was lost');
    }

    // A separate key per attempt prevents an expired attempt from overwriting another's file.
    const storageKey = `books/jobs/${job.id}/${token}.epub`;
    await storage.upload(storageKey, fic.epub, 'application/epub+zip');
    await renewal;
    if (claimLost) {
      throw new Error('Job claim was lost');
    }

    const completed = await completeJob(db, job.id, token, {
      title: fic.title?.trim() || 'Untitled',
      authors: fic.author?.trim() ? [fic.author.trim()] : [],
      description: fic.description,
      storageKey,
    });
    if (!completed) {
      throw new Error('Job claim was lost');
    }
    return { status: 'completed' as const, jobId: job.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    try {
      const failed = await failJob(db, job.id, token, message);
      if (!failed) {
        console.error('Could not mark job failed; claim expired or changed:', job.id, message);
      }
    } catch (failureError) {
      console.error('Failed to record job error:', job.id, failureError);
    }
    return {
      status: 'failed' as const,
      jobId: job.id,
      message,
      rateLimited: error instanceof FicHubRequestError && error.status === 429,
    };
  } finally {
    clearInterval(timer);
    await renewal;
  }
}
