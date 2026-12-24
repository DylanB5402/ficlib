import type { Storage } from '@fic/storage';
import { vi } from 'vitest';

export function createMockStorage() {
  return {
    upload: vi.fn<Storage['upload']>(),
    get: vi.fn<Storage['get']>(),
    delete: vi.fn<Storage['delete']>(),
  };
}
