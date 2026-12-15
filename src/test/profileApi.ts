/**
 * Component-test double for the /api/profile endpoint. Stubs global fetch
 * with an in-memory profile so page tests exercise the real client code.
 */
import { vi } from "vitest";
import type { Profile } from "@/lib/profile";
import { validateProfileInput } from "@/lib/profileInput";

export interface ProfileApiMock {
  /** What the "server" currently stores. */
  stored(): Profile;
  /** Make the next PUT fail with a 500 envelope. */
  failNextSave(): void;
  /** Make the next PUT fail with a 400 validation envelope carrying these fields. */
  rejectNextSave(fields: Record<string, string>): void;
  /** Number of PUT requests received. */
  saves(): number;
  /** Hold the next PUT open until the returned function is called. */
  holdNextSave(): () => void;
}

/** The signed-in user that GET /api/me reports in component tests. */
export const TEST_USER = { id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", email: "alex@example.com" };

export function installProfileApi(
  initial: Profile = { skills: [] },
  options: { failLoad?: boolean; user?: { id: string; email: string } | null } = {},
): ProfileApiMock {
  let stored: Profile = structuredClone(initial);
  let failSave = false;
  let rejectFields: Record<string, string> | null = null;
  let saves = 0;
  let hold: Promise<void> | null = null;

  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const method = (init?.method ?? "GET").toUpperCase();
      if (url.endsWith("/api/me")) {
        const user = options.user === undefined ? TEST_USER : options.user;
        return user
          ? json(200, { data: user })
          : json(401, { error: { code: "unauthorized", message: "Please sign in." } });
      }
      if (!url.endsWith("/api/profile"))
        return json(404, { error: { code: "not_found", message: "Not found." } });
      if (method === "GET") {
        if (options.failLoad)
          return json(500, { error: { code: "internal", message: "Something went wrong." } });
        return json(200, { data: stored });
      }
      if (method === "PUT") {
        saves += 1;
        if (hold) {
          const waiting = hold;
          hold = null;
          await waiting;
        }
        if (failSave) {
          failSave = false;
          return json(500, { error: { code: "internal", message: "Something went wrong." } });
        }
        if (rejectFields) {
          const fields = rejectFields;
          rejectFields = null;
          return json(400, {
            error: { code: "validation_failed", message: "Some fields are invalid.", fields },
          });
        }
        // Validate like the real route handler, so tests catch client/server drift (PROF-1).
        const checked = validateProfileInput(JSON.parse(String(init?.body)).profile);
        if (!checked.ok) {
          return json(400, {
            error: { code: "validation_failed", message: checked.error, fields: checked.fields },
          });
        }
        stored = checked.value;
        return json(200, { data: stored });
      }
      return json(405, { error: { code: "validation_failed", message: "Method not allowed." } });
    }),
  );

  return {
    stored: () => stored,
    failNextSave: () => {
      failSave = true;
    },
    rejectNextSave: (fields) => {
      rejectFields = fields;
    },
    saves: () => saves,
    holdNextSave: () => {
      let release = () => {};
      hold = new Promise<void>((resolve) => {
        release = resolve;
      });
      return release;
    },
  };
}
