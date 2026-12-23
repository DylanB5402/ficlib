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


