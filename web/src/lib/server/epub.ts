import { Book } from '@likecoin/epub-ts/node';

export interface EpubMetadata {
  title: string;
  authors: string[];
  description: string | null;
  language: string | null;
}

/** Extract metadata from an EPUB, rejecting files the parser cannot open. */
export async function extractEpubMetadata(contents: ArrayBuffer, filename: string): Promise<EpubMetadata> {
  const book = new Book(contents);
  try {
    await book.opened;
    const metadata = book.packaging.metadata;
    const author = metadata.creator?.trim();
    const fallbackTitle = filename.replace(/\.epub$/i, '').trim() || 'Untitled';

    return {
      title: metadata.title?.trim() || fallbackTitle,
      authors: author ? [author] : [],
      description: metadata.description?.trim() || null,
      language: metadata.language?.trim() || null,
    };
  } finally {
    book.destroy();
  }
}
