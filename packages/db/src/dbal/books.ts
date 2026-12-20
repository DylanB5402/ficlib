import type { Database } from '../client.js';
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
