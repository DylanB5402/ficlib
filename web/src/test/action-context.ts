import type { ActionAPIContext } from 'astro:actions';
import { vi, type Mock } from 'vitest';

export type MockSession = {
  regenerate: Mock<() => Promise<void>>;
  set: Mock;
  destroy: Mock;
};

export function createMockSession(): MockSession {
  return {
    regenerate: vi.fn().mockResolvedValue(undefined),
    set: vi.fn(),
    destroy: vi.fn(),
  };
}

export function createMockActionContext(options: {
  db: ActionAPIContext['locals']['db'];
  session?: MockSession;
}): ActionAPIContext {
  return { locals: { db: options.db }, session: options.session } as unknown as ActionAPIContext;
}
