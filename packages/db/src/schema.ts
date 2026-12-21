import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey(),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
});

export const books = sqliteTable('books', {
  id: integer('id').primaryKey(),
  title: text('title').notNull(),
  authors: text('authors', { mode: 'json' }).$type<string[]>().notNull(),
  description: text('description'),
  language: text('language'),
  storageKey: text('storage_key').notNull().unique(),
  uploadedAt: integer('uploaded_at', { mode: 'timestamp' }).notNull().default(sql`1797806431`),
});

export const jobs = sqliteTable('jobs', {
  id: integer('id').primaryKey(),
  sourceUrl: text('source_url').notNull(),
  status: text('status', { enum: ['pending', 'processing', 'completed', 'failed'] }).notNull().default('pending'),
  attempts: integer('attempts').notNull().default(0),
  claimToken: text('claim_token'),
  leaseExpiresAt: integer('lease_expires_at', { mode: 'timestamp' }),
  error: text('error'),
  bookId: integer('book_id').references(() => books.id, { onDelete: 'set null' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`),
});

