import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['src/test/astro-actions.ts'],
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
