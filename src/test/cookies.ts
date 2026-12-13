/**
 * Test double for `next/headers` cookies(). Use with:
 *   vi.mock("next/headers", () => cookiesMock);
 * and set cookies with `cookieJar.set(name, value)` in a test.
 */
export const cookieJar = new Map<string, string>();

const store = {
  get: (name: string) => (cookieJar.has(name) ? { name, value: cookieJar.get(name)! } : undefined),
  getAll: () => [...cookieJar].map(([name, value]) => ({ name, value })),
  has: (name: string) => cookieJar.has(name),
  set: (name: string | { name: string; value: string }, value?: string) => {
    if (typeof name === "object") cookieJar.set(name.name, name.value);
    else cookieJar.set(name, value ?? "");
  },
  delete: (name: string) => cookieJar.delete(name),
};

export const cookiesMock = {
  cookies: async () => store,
  headers: async () => new Headers(),
};
