import { vi } from "vitest";

// Zajedničko za testove server akcija: lažna sesija + next/cache i next/navigation bez Next runtimea
export const session = { current: null as null | { user: { id: string; name: string; email: string } } };

export class RedirectError extends Error {
  constructor(public url: string) {
    super(`NEXT_REDIRECT ${url}`);
  }
}

vi.mock("@/lib/auth", () => ({
  getSession: async () => session.current,
  getRawSession: async () => session.current,
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new RedirectError(url);
  },
}));
