import { beforeEach, describe, expect, it } from "vitest";
import { addSkill } from "@/lib/profile";
import { MemoryProfileRepository } from "../db/memory";
import { createProfileService } from "./profileService";

const alice = { id: "user-alice", email: "alice@example.com" };
const bob = { id: "user-bob", email: "bob@example.com" };
const S1 = "11111111-1111-4111-8111-111111111111";

const oneSkill = {
  skills: [{ id: S1, name: "TypeScript", status: "self-reported", evidence: [] }],
};

describe("profile service", () => {
  let repo: MemoryProfileRepository;
  beforeEach(() => {
    repo = new MemoryProfileRepository();
  });

  it("returns an empty profile for a new user", async () => {
    expect(await createProfileService(repo, alice).load()).toEqual({ skills: [] });
  });

  it("saves valid input and loads it back", async () => {
    const svc = createProfileService(repo, alice);
    const r = await svc.replace(oneSkill);
    expect(r.ok).toBe(true);
    expect(await svc.load()).toEqual(oneSkill);
  });

  it("keeps each user's profile isolated", async () => {
    await createProfileService(repo, alice).replace(oneSkill);
    expect(await createProfileService(repo, bob).load()).toEqual({ skills: [] });

    await createProfileService(repo, bob).replace({ skills: [] });
    expect(await createProfileService(repo, alice).load()).toEqual(oneSkill);
  });

  it("does not save invalid input and leaves the stored profile unchanged", async () => {
    const svc = createProfileService(repo, alice);
    await svc.replace(oneSkill);
    const r = await svc.replace({
      skills: [{ id: S1, name: "", status: "unknown", evidence: [] }],
    });
    expect(r.ok).toBe(false);
    expect(await svc.load()).toEqual(oneSkill);
  });

  it("applies a domain change with update() and persists it for that user only", async () => {
    const svc = createProfileService(repo, alice);
    const r = await svc.update((p) =>
      addSkill(p, { name: "SQL", status: "unknown" }, "22222222-2222-4222-8222-222222222222"),
    );
    expect(r.ok).toBe(true);
    expect((await svc.load()).skills.map((s) => s.name)).toEqual(["SQL"]);
    expect(await createProfileService(repo, bob).load()).toEqual({ skills: [] });
  });

  it("does not save when the domain change fails", async () => {
    const svc = createProfileService(repo, alice);
    await svc.replace(oneSkill);
    const r = await svc.update((p) => addSkill(p, { name: "typescript", status: "unknown" }, "x"));
    expect(r).toMatchObject({ ok: false, error: expect.stringMatching(/already in your profile/) });
    expect(await svc.load()).toEqual(oneSkill);
  });

  it("update() re-validates the domain result before saving", async () => {
    const svc = createProfileService(repo, alice);
    const r = await svc.update(() => ({
      ok: true,
      value: { skills: [{ id: "not-a-uuid", name: "Go", status: "unknown", evidence: [] }] },
    }));
    expect(r.ok).toBe(false);
    expect(await svc.load()).toEqual({ skills: [] });
  });

  it("returns copies so callers cannot mutate stored data", async () => {
    const svc = createProfileService(repo, alice);
    await svc.replace(oneSkill);
    const loaded = await svc.load();
    loaded.skills[0].name = "Mutated";
    expect((await svc.load()).skills[0].name).toBe("TypeScript");
  });
});
