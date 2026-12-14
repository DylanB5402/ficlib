import { vi } from 'vitest';

vi.mock('astro:actions', () => {
  class ActionError extends Error {
    code: string;

    constructor({ code, message }: { code: string; message: string }) {
      super(message);
      this.code = code;
    }
  }

  return { ActionError, defineAction: (action: unknown) => action };
});
