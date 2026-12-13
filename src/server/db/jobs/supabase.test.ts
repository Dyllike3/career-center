// @vitest-environment node
// Mocked-client tests only. They prove the query shapes and row mapping, NOT behavior
// against a real Supabase project (see docs/ci-cd.md and docs/production-setup.md).
import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TargetJob } from "@/lib/contracts";
import { SupabaseJobRepository } from "./supabase";

const ALICE = "aaaaaaaa-0000-4000-8000-000000000001";
const ID = "11111111-1111-4111-8111-111111111111";
const NOW = "2026-12-13T10:00:00.000Z";

type Call = [string, ...unknown[]];

/** Chainable fake of the PostgREST builder: records calls, resolves to `result` when awaited. */
function fakeClient(result: {
  data?: unknown;
  error?: { code?: string; message?: string } | null;
}) {
  const calls: Call[] = [];
  const builder: unknown = new Proxy(
    {},
    {
      get(_t, prop: string) {
        if (prop === "then") {
          return (resolve: (v: unknown) => unknown) =>
            resolve({ data: null, error: null, ...result });
        }
        return (...args: unknown[]) => {
          calls.push([prop, ...args]);
          return builder;
        };
      },
    },
  );
  return {
    client: {
      from: (...a: unknown[]) => (calls.push(["from", ...a]), builder),
    } as unknown as SupabaseClient,
    calls,
  };
}

const job: TargetJob = {
  id: ID,
  title: "Frontend Engineer",
  company: "Example Corp",
  requirements: [],
  createdAt: NOW,
};

describe("SupabaseJobRepository (mocked client)", () => {
  it("lists the user's rows newest first and maps columns to a TargetJob", async () => {
    const { client, calls } = fakeClient({
      data: [
        {
          id: ID,
          title: "T",
          company: null,
          url: "https://example.com",
          description: null,
          created_at: NOW,
        },
      ],
    });
    const jobs = await new SupabaseJobRepository(client, ALICE).list(ALICE);
    expect(jobs).toEqual([
      {
        id: ID,
        title: "T",
        url: "https://example.com",
        requirements: [],
        createdAt: NOW,
      },
    ]);
    expect(calls).toContainEqual(["from", "target_jobs"]);
    expect(calls).toContainEqual(["eq", "user_id", ALICE]);
    expect(calls).toContainEqual(["order", "created_at", { ascending: false }]);
  });

  it("returns null when a single job is not found", async () => {
    const { client } = fakeClient({ data: null });
    expect(
      await new SupabaseJobRepository(client, ALICE).get(ALICE, ID),
    ).toBeNull();
  });

  it("inserts a row with the session user and null for absent optional fields", async () => {
    const { client, calls } = fakeClient({});
    await new SupabaseJobRepository(client, ALICE).create(ALICE, job);
    expect(calls).toContainEqual([
      "insert",
      {
        id: ID,
        user_id: ALICE,
        title: "Frontend Engineer",
        company: "Example Corp",
        url: null,
        description: null,
        created_at: NOW,
      },
    ]);
  });

  it("scopes update and delete by both id and user, and reports whether a row matched", async () => {
    const hit = fakeClient({ data: [{ id: ID }] });
    const repo = new SupabaseJobRepository(hit.client, ALICE);
    expect(await repo.update(ALICE, job)).toBe(true);
    expect(await repo.delete(ALICE, ID)).toBe(true);
    for (const [name, value] of [
      ["id", ID],
      ["user_id", ALICE],
    ] as const) {
      expect(
        hit.calls.filter(
          (c) => c[0] === "eq" && c[1] === name && c[2] === value,
        ),
      ).toHaveLength(2);
    }
    const miss = fakeClient({ data: [] });
    const missRepo = new SupabaseJobRepository(miss.client, ALICE);
    expect(await missRepo.update(ALICE, job)).toBe(false);
    expect(await missRepo.delete(ALICE, ID)).toBe(false);
  });

  it("refuses to be used for a different user than the session user", async () => {
    const { client } = fakeClient({});
    await expect(
      new SupabaseJobRepository(client, ALICE).list("someone-else"),
    ).rejects.toThrow(/different user/);
  });

  it("throws errors that carry only the Postgres code, never the message", async () => {
    const { client } = fakeClient({
      error: { code: "42501", message: "secret row detail" },
    });
    const err = await new SupabaseJobRepository(client, ALICE)
      .list(ALICE)
      .catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toContain("42501");
    expect((err as Error).message).not.toContain("secret row detail");
  });
});
