// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuthUser, TargetJob } from "@/lib/contracts";
import { REQUIREMENT_LIMITS } from "@/lib/jobRequirements";
import { getMemoryJobRepository, resetMemoryJobs } from "@/server/db/jobs/memory";
import { LlmUnavailableError, type JsonCompletionRequest, type LlmClient } from "@/server/llm";
import { createJobRequirementService } from "./jobRequirementService";
import { AiInvalidOutputError } from "./resumeImportService";

const alice: AuthUser = { id: "aaaaaaaa-0000-4000-8000-000000000001", email: "alice@example.com" };
const bob: AuthUser = { id: "bbbbbbbb-0000-4000-8000-000000000002", email: "bob@example.com" };

const JOB_ID = "11111111-1111-4111-8111-111111111111";
const DESCRIPTION = "You must have TypeScript and React.\nNice to have: GraphQL.";

let counter = 0;
const newId = () => `22222222-2222-4222-8222-${String(++counter).padStart(12, "0")}`;

const job = (over: Partial<TargetJob> = {}): TargetJob => ({
  id: JOB_ID,
  title: "Frontend Engineer",
  description: DESCRIPTION,
  requirements: [],
  createdAt: "2026-12-13T10:00:00.000Z",
  ...over,
});

function llmReturning(output: unknown) {
  const completeJson = vi.fn<(request: JsonCompletionRequest) => Promise<unknown>>(
    async () => output,
  );
  return { client: { completeJson } as LlmClient, completeJson };
}

const GOOD = {
  requirements: [
    { name: "TypeScript", importance: "required" },
    { name: "GraphQL", importance: "preferred" },
  ],
};

const serviceFor = (user: AuthUser, llm: LlmClient) =>
  createJobRequirementService(getMemoryJobRepository(), llm, user, { newId });

describe("jobRequirementService", () => {
  beforeEach(() => {
    resetMemoryJobs();
    counter = 0;
  });

  describe("propose (AC2, AC3, AC4, AC5, AC6)", () => {
    it("asks the model with the jd-extraction task and the description as the document", async () => {
      await getMemoryJobRepository().create(alice.id, job());
      const { client, completeJson } = llmReturning(GOOD);
      const result = await serviceFor(alice, client).propose(JOB_ID);
      expect(result).toMatchObject({ ok: true });
      const request = completeJson.mock.calls[0][0];
      expect(request.task).toBe("jd-extraction");
      expect(request.document).toBe(DESCRIPTION);
      expect(request.user).toContain("<job_description>");
    });

    it("returns validated proposals and saves nothing", async () => {
      const repo = getMemoryJobRepository();
      await repo.create(alice.id, job());
      const { client } = llmReturning({
        requirements: [...GOOD.requirements, { name: "Haskell", importance: "required" }],
      });
      const result = await serviceFor(alice, client).propose(JOB_ID);
      expect(result.ok && result.value.requirements.map((r) => r.name)).toEqual([
        "TypeScript",
        "GraphQL",
      ]);
      expect(result.ok && result.value.rejected.map((r) => r.name)).toEqual(["Haskell"]);
      expect((await repo.get(alice.id, JOB_ID))?.requirements).toEqual([]);
    });

    it("flags requirements that are already saved", async () => {
      await getMemoryJobRepository().create(
        alice.id,
        job({ requirements: [{ id: newId(), name: "react", importance: "required" }] }),
      );
      const { client } = llmReturning({
        requirements: [{ name: "React", importance: "required" }],
      });
      const result = await serviceFor(alice, client).propose(JOB_ID);
      expect(result.ok && result.value.requirements[0].alreadySaved).toBe(true);
    });

    it("answers not_found for a missing job, a non-UUID id, and another user's job without calling the model", async () => {
      await getMemoryJobRepository().create(alice.id, job());
      const { client, completeJson } = llmReturning(GOOD);
      expect(await serviceFor(bob, client).propose(JOB_ID)).toEqual({
        ok: false,
        kind: "not_found",
      });
      expect(await serviceFor(alice, client).propose("nope")).toEqual({
        ok: false,
        kind: "not_found",
      });
      expect(
        await serviceFor(alice, client).propose("33333333-3333-4333-8333-333333333333"),
      ).toEqual({ ok: false, kind: "not_found" });
      expect(completeJson).not.toHaveBeenCalled();
    });

    it("asks for a description first when the job has none, without calling the model", async () => {
      await getMemoryJobRepository().create(alice.id, job({ description: undefined }));
      const { client, completeJson } = llmReturning(GOOD);
      const result = await serviceFor(alice, client).propose(JOB_ID);
      expect(result).toMatchObject({
        ok: false,
        kind: "validation",
        fields: { description: expect.any(String) },
      });
      expect(completeJson).not.toHaveBeenCalled();
    });

    it("throws AiInvalidOutputError for an unusable model response", async () => {
      await getMemoryJobRepository().create(alice.id, job());
      const { client } = llmReturning("not json at all, {secret}");
      await expect(serviceFor(alice, client).propose(JOB_ID)).rejects.toBeInstanceOf(
        AiInvalidOutputError,
      );
    });

    it("lets LlmUnavailableError through and saves nothing", async () => {
      const repo = getMemoryJobRepository();
      await repo.create(alice.id, job());
      const client: LlmClient = {
        completeJson: async () => {
          throw new LlmUnavailableError("down");
        },
      };
      await expect(serviceFor(alice, client).propose(JOB_ID)).rejects.toBeInstanceOf(
        LlmUnavailableError,
      );
      expect((await repo.get(alice.id, JOB_ID))?.requirements).toEqual([]);
    });
  });

  describe("accept (AC7, AC9)", () => {
    const never = llmReturning(GOOD).client;

    it("saves only the selected requirements with server-made ids", async () => {
      const repo = getMemoryJobRepository();
      await repo.create(alice.id, job());
      const result = await serviceFor(alice, never).accept(JOB_ID, {
        requirements: [{ name: "TypeScript", importance: "required", id: "evil" }],
      });
      expect(result.ok).toBe(true);
      const saved = (await repo.get(alice.id, JOB_ID))?.requirements;
      expect(saved).toEqual([
        { id: expect.stringMatching(/^2222/), name: "TypeScript", importance: "required" },
      ]);
    });

    it("keeps a verbatim quote and rejects one the description does not contain", async () => {
      await getMemoryJobRepository().create(alice.id, job());
      const svc = serviceFor(alice, never);
      const good = await svc.accept(JOB_ID, {
        requirements: [
          { name: "GraphQL", importance: "preferred", sourceQuote: "Nice to have: GraphQL." },
        ],
      });
      expect(good.ok && good.value.job.requirements[0].sourceQuote).toBe("Nice to have: GraphQL.");
      const bad = await svc.accept(JOB_ID, {
        requirements: [
          { name: "React", importance: "required", sourceQuote: "Made up sentence about React." },
        ],
      });
      expect(bad).toMatchObject({ ok: false, kind: "validation" });
    });

    it("skips names already saved and never overwrites them", async () => {
      const repo = getMemoryJobRepository();
      await repo.create(
        alice.id,
        job({ requirements: [{ id: newId(), name: "React", importance: "required" }] }),
      );
      const result = await serviceFor(alice, never).accept(JOB_ID, {
        requirements: [
          { name: "react", importance: "preferred" },
          { name: "Go", importance: "preferred" },
        ],
      });
      expect(result.ok && result.value.skipped).toEqual(["react"]);
      expect(result.ok && result.value.added.map((r) => r.name)).toEqual(["Go"]);
      const saved = (await repo.get(alice.id, JOB_ID))?.requirements;
      expect(saved?.find((r) => r.name === "React")?.importance).toBe("required");
    });

    it("returns a limit result beyond 50 requirements and saves nothing", async () => {
      const repo = getMemoryJobRepository();
      const existing = Array.from({ length: REQUIREMENT_LIMITS.maxPerJob - 1 }, (_, i) => ({
        id: newId(),
        name: `Skill ${i}`,
        importance: "required" as const,
      }));
      await repo.create(alice.id, job({ requirements: existing }));
      const result = await serviceFor(alice, never).accept(JOB_ID, {
        requirements: [
          { name: "One more", importance: "required" },
          { name: "Two more", importance: "required" },
        ],
      });
      expect(result).toMatchObject({ ok: false, kind: "limit" });
      expect((await repo.get(alice.id, JOB_ID))?.requirements).toHaveLength(existing.length);
    });

    it("isolates users: B cannot add to A's job", async () => {
      const repo = getMemoryJobRepository();
      await repo.create(alice.id, job());
      const result = await serviceFor(bob, never).accept(JOB_ID, {
        requirements: [{ name: "TypeScript", importance: "required" }],
      });
      expect(result).toEqual({ ok: false, kind: "not_found" });
      expect((await repo.get(alice.id, JOB_ID))?.requirements).toEqual([]);
    });

    it("validates before touching storage (invalid body, unknown job)", async () => {
      const svc = serviceFor(alice, never);
      expect(await svc.accept(JOB_ID, { requirements: [] })).toEqual({
        ok: false,
        kind: "not_found",
      });
      await getMemoryJobRepository().create(alice.id, job());
      expect(await svc.accept(JOB_ID, { requirements: [] })).toMatchObject({
        ok: false,
        kind: "validation",
      });
    });
  });

  describe("remove (AC8)", () => {
    const never = llmReturning(GOOD).client;
    const REQ = "44444444-4444-4444-8444-444444444444";

    it("removes one requirement of the user's own job", async () => {
      const repo = getMemoryJobRepository();
      await repo.create(
        alice.id,
        job({ requirements: [{ id: REQ, name: "React", importance: "required" }] }),
      );
      expect(await serviceFor(alice, never).remove(JOB_ID, REQ)).toEqual({
        ok: true,
        value: undefined,
      });
      expect((await repo.get(alice.id, JOB_ID))?.requirements).toEqual([]);
    });

    it("answers not_found for unknown ids, non-UUIDs, and another user's job", async () => {
      const repo = getMemoryJobRepository();
      await repo.create(
        alice.id,
        job({ requirements: [{ id: REQ, name: "React", importance: "required" }] }),
      );
      expect(await serviceFor(bob, never).remove(JOB_ID, REQ)).toEqual({
        ok: false,
        kind: "not_found",
      });
      expect(await serviceFor(alice, never).remove(JOB_ID, "x")).toEqual({
        ok: false,
        kind: "not_found",
      });
      expect(
        await serviceFor(alice, never).remove(JOB_ID, "55555555-5555-4555-8555-555555555555"),
      ).toEqual({ ok: false, kind: "not_found" });
      expect((await repo.get(alice.id, JOB_ID))?.requirements).toHaveLength(1);
    });

    it("treats an upper-case requirement id the same as lower-case", async () => {
      const repo = getMemoryJobRepository();
      await repo.create(
        alice.id,
        job({ requirements: [{ id: REQ, name: "React", importance: "required" }] }),
      );
      const result = await serviceFor(alice, never).remove(JOB_ID.toUpperCase(), REQ.toUpperCase());
      expect(result.ok).toBe(true);
    });
  });

  describe("repository behavior kept from #10 (AC9)", () => {
    it("keeps requirements when the job is edited and drops them when the job is deleted", async () => {
      const repo = getMemoryJobRepository();
      const withReq = job({
        requirements: [{ id: newId(), name: "React", importance: "required" }],
      });
      await repo.create(alice.id, withReq);
      await repo.update(alice.id, { ...withReq, title: "Renamed" });
      expect((await repo.get(alice.id, JOB_ID))?.requirements).toHaveLength(1);
      await repo.delete(alice.id, JOB_ID);
      expect(await repo.get(alice.id, JOB_ID)).toBeNull();
    });
  });
});

describe("QA-1 legacy corrections use normal isolated acceptance", () => {
  beforeEach(() => {
    resetMemoryJobs();
    counter = 0;
  });
  it("retains legacy identity/qualification while explicitly adding a grounded name; foreign users cannot correct it", async () => {
    const repo = getMemoryJobRepository();
    const quote = "1+ year of experience with TypeScript.";
    const old = {
      id: newId(),
      name: "1+ year of experience with TypeScript",
      importance: "preferred" as const,
      sourceQuote: quote,
    };
    await repo.create(alice.id, job({ description: quote, requirements: [old] }));
    const { client, completeJson } = llmReturning(null);
    const input = {
      requirements: [{ name: "TypeScript", importance: "preferred", sourceQuote: quote }],
    };
    expect(await serviceFor(bob, client).accept(JOB_ID, input)).toEqual({
      ok: false,
      kind: "not_found",
    });
    const corrected = await serviceFor(alice, client).accept(JOB_ID, input);
    expect(corrected.ok && corrected.value.job.requirements[0]).toEqual(old);
    expect((await repo.get(alice.id, JOB_ID))?.requirements).toHaveLength(2);
    expect((await repo.get(alice.id, JOB_ID))?.requirements[1]).toMatchObject({
      name: "TypeScript",
      importance: "preferred",
      sourceQuote: quote,
    });
    expect(completeJson).not.toHaveBeenCalled();
  });
});
