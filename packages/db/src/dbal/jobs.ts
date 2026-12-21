import { and, desc, eq, gt, lte, sql } from 'drizzle-orm';
import type { Database } from '../client.js';
import { books, jobs } from '../schema.js';

export async function createJob(db: Database, sourceUrl: string) {
  const [job] = await db.insert(jobs).values({ sourceUrl }).returning();
  return job;
}

export async function getJob(db: Database, id: number) {
  const [job] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
  return job;
}

export async function listJobs(db: Database, options: { limit: number; offset: number }) {
  const rows = await db.select().from(jobs).orderBy(desc(jobs.createdAt), desc(jobs.id))
    .limit(options.limit + 1).offset(options.offset);
  return { jobs: rows.slice(0, options.limit), hasNextPage: rows.length > options.limit };
}

/** Claim the oldest pending job with one atomic update. Returns undefined if none is available. */
export async function claimNextJob(db: Database, claimToken: string, leaseSeconds: number) {
  if (!Number.isSafeInteger(leaseSeconds) || leaseSeconds <= 0) throw new Error('leaseSeconds must be a positive integer');

  const [job] = await db.update(jobs).set({
    status: 'processing',
    attempts: sql`${jobs.attempts} + 1`,
    claimToken,
    leaseExpiresAt: sql`unixepoch() + ${leaseSeconds}`,
    error: null,
    updatedAt: sql`unixepoch()`,
  }).where(and(
    eq(jobs.status, 'pending'),
    eq(jobs.id, sql`(SELECT id FROM jobs WHERE status = 'pending' ORDER BY created_at, id LIMIT 1)`),
  )).returning();
  return job;
}

function activeClaim(id: number, claimToken: string) {
  return and(eq(jobs.id, id), eq(jobs.status, 'processing'), eq(jobs.claimToken, claimToken), gt(jobs.leaseExpiresAt, sql`unixepoch()`));
}

/** Returns undefined if the claim has been lost or expired. */
export async function renewJobLease(db: Database, id: number, claimToken: string, leaseSeconds: number) {
  if (!Number.isSafeInteger(leaseSeconds) || leaseSeconds <= 0) throw new Error('leaseSeconds must be a positive integer');
  const [job] = await db.update(jobs).set({
    leaseExpiresAt: sql`unixepoch() + ${leaseSeconds}`,
    updatedAt: sql`unixepoch()`,
  }).where(activeClaim(id, claimToken)).returning();
  return job;
}

/** Atomically record the book and complete the job while the claim remains valid. */
export async function completeJob(db: Database, id: number, claimToken: string, book: {
  title: string;
  authors: string[];
  description?: string | null;
  language?: string | null;
  storageKey: string;
}) {
  return db.transaction(async (tx) => {
    const [claimed] = await tx.update(jobs).set({ status: 'completed', updatedAt: sql`unixepoch()` })
      .where(activeClaim(id, claimToken)).returning();
    if (!claimed) return undefined;

    const [created] = await tx.insert(books).values({ ...book, uploadedAt: new Date() }).returning();
    if (!created) throw new Error('Failed to create book');
    const [completed] = await tx.update(jobs).set({
      bookId: created.id,
      claimToken: null,
      leaseExpiresAt: null,
    }).where(eq(jobs.id, id)).returning();
    return completed;
  });
}

export async function failJob(db: Database, id: number, claimToken: string, error: string) {
  const [job] = await db.update(jobs).set({
    status: 'failed', error, claimToken: null, leaseExpiresAt: null, updatedAt: sql`unixepoch()`,
  }).where(activeClaim(id, claimToken)).returning();
  return job;
}

/** Mark interrupted attempts failed without automatically retrying them. */
export async function failExpiredJobs(db: Database) {
  return db.update(jobs).set({
    status: 'failed', error: 'Job interrupted: worker lease expired.', claimToken: null,
    leaseExpiresAt: null, updatedAt: sql`unixepoch()`,
  }).where(and(eq(jobs.status, 'processing'), lte(jobs.leaseExpiresAt, sql`unixepoch()`))).returning();
}

export async function retryJob(db: Database, id: number) {
  const [job] = await db.update(jobs).set({
    status: 'pending', error: null, claimToken: null, leaseExpiresAt: null, updatedAt: sql`unixepoch()`,
  }).where(and(eq(jobs.id, id), eq(jobs.status, 'failed'))).returning();
  return job;
}
