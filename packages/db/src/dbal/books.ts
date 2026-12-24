import type { Database } from '../client.js';
import { asc, desc, eq, like, or, sql } from 'drizzle-orm';
import { books } from '../schema.js';

export async function getBookById(db: Database, id: number) {
  const [book] = await db.select().from(books).where(eq(books.id, id)).limit(1);
  return book;
}

export async function deleteBook(db: Database, id: number) {
  await db.delete(books).where(eq(books.id, id));
}

export async function createBook(db: Database, book: {
  title: string;
  authors: string[];
  description?: string | null;
  language?: string | null;
  storageKey: string;
}) {
  await db.insert(books).values({ ...book, uploadedAt: new Date() });
}

export async function getBookByStorageKey(db: Database, storageKey: string) {
  const [book] = await db.select().from(books).where(eq(books.storageKey, storageKey)).limit(1);
  return book;
}

export async function getBookByFicRequestId(db: Database, requestId: string) {
  const prefix = `books/fichub/${requestId.toLowerCase()}`;
  const [book] = await db.select().from(books)
    .where(or(
      eq(books.storageKey, `${prefix}.epub`),
      like(books.storageKey, `${prefix}/%`),
      like(books.storageKey, `books/fichub/% - ${requestId.toLowerCase()}.epub`),
    ))
    .limit(1);
  return book;
}

export async function createBookIfMissing(db: Database, book: {
  title: string;
  authors: string[];
  description?: string | null;
  storageKey: string;
}) {
  const [created] = await db.insert(books).values({ ...book, uploadedAt: new Date() })
    .onConflictDoNothing({ target: books.storageKey }).returning();
  return created ?? await getBookByStorageKey(db, book.storageKey);
}

export async function listBooks(db: Database, options: { limit: number; offset: number; sort?: 'recent' | 'title' }) {
  const rows = await db.select().from(books)
    .orderBy(...(options.sort === 'title'
      ? [sql`${books.title} COLLATE NOCASE`, asc(books.id)]
      : [desc(books.uploadedAt), desc(books.id)]))
    .limit(options.limit + 1)
    .offset(options.offset);

  return {
    books: rows.slice(0, options.limit),
    hasNextPage: rows.length > options.limit,
  };
}
