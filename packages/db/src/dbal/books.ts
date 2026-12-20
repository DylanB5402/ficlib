import type { Database } from '../client.js';
import { desc } from 'drizzle-orm';
import { books } from '../schema.js';

export async function createBook(db: Database, book: {
  title: string;
  authors: string[];
  description?: string | null;
  language?: string | null;
  storageKey: string;
}) {
  await db.insert(books).values({ ...book, uploadedAt: new Date() });
}

export async function listBooks(db: Database, options: { limit: number; offset: number }) {
  const rows = await db.select().from(books)
    .orderBy(desc(books.uploadedAt), desc(books.id))
    .limit(options.limit + 1)
    .offset(options.offset);

  return {
    books: rows.slice(0, options.limit),
    hasNextPage: rows.length > options.limit,
  };
}
