import { describe, expect, it } from "vitest";
import type { InterviewQuestion } from "./contracts";
import {
  applyInterviewAnswer,
  cancelFollowUp,
  chooseAnswer,
  completeFollowUp,
  currentStep,
  findAskableSkill,
  INTERVIEW_LIMITS,
  proposalFor,
  questionIdFor,
  selectQuestions,
  skillIdFromQuestionId,
  startSession,
  validateAnswerInput,
  validateDecisionInput,
  type InterviewSession,
} from "./interview";
import type { Profile, Skill, SkillStatus } from "./profile";

let n = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;

function skill(name: string, status: SkillStatus, evidence = 0): Skill {
  return {
    id: uuid(),
    name,
    status,
    evidence: Array.from({ length: evidence }, (_, i) => ({
      id: uuid(),
      text: `${name} evidence ${i + 1}`,
    })),
  };
}

const profileOf = (...skills: Skill[]): Profile => ({ skills });

describe("question selection", () => {
  it("asks unknown skills first, then self-reported without evidence, in profile order", () => {
    const p = profileOf(
      skill("Python", "self-reported"),
      skill("Docker", "unknown"),
      skill("SQL", "self-reported"),
      skill("Go", "unknown"),
    );
    const qs = selectQuestions(p);
    expect(qs.map((q) => [q.skillName, q.reason])).toEqual([
      ["Docker", "unknown"],
      ["Go", "unknown"],
      ["Python", "unproven"],
      ["SQL", "unproven"],
    ]);
  });

  it("never asks about demonstrated skills, confirmed gaps, or self-reported skills with evidence", () => {
    const p = profileOf(
      skill("TypeScript", "demonstrated", 1),
      skill("Rust", "confirmed-gap"),
      skill("React", "self-reported", 2),
      skill("Docker", "unknown"),
    );
    expect(selectQuestions(p).map((q) => q.skillName)).toEqual(["Docker"]);
  });

  it("returns nothing for an empty profile or one with nothing to ask", () => {
    expect(selectQuestions(profileOf())).toEqual([]);
    expect(selectQuestions(profileOf(skill("TypeScript", "demonstrated", 1)))).toEqual([]);
  });

  it("asks at most 10 questions", () => {
    const p = profileOf(...Array.from({ length: 14 }, (_, i) => skill(`Skill ${i}`, "unknown")));
    const qs = selectQuestions(p);
    expect(qs).toHaveLength(INTERVIEW_LIMITS.maxQuestions);
    expect(qs[0].skillName).toBe("Skill 0");
    expect(qs[9].skillName).toBe("Skill 9");
  });

  it("excludes skills that already have an answer waiting for a decision", () => {
    const docker = skill("Docker", "unknown");
    const p = profileOf(docker, skill("Go", "unknown"));
    expect(selectQuestions(p, [docker.id]).map((q) => q.skillName)).toEqual(["Go"]);
  });

  it("uses a template prompt naming the skill and a question id derived from the skill id", () => {
    const docker = skill("Docker", "unknown");
    const [q] = selectQuestions(profileOf(docker));
    expect(q.prompt).toBe("Have you used Docker? If so, tell us where and what you did with it.");
    expect(q.id).toBe(questionIdFor(docker.id));
    expect(skillIdFromQuestionId(q.id)).toBe(docker.id);
  });

  it("rejects question ids that are not ours", () => {
    expect(skillIdFromQuestionId("not-a-question")).toBeNull();
    expect(skillIdFromQuestionId("skill:not-a-uuid")).toBeNull();
    expect(skillIdFromQuestionId("")).toBeNull();
  });

  it("findAskableSkill only returns skills the selection table would ask about", () => {
    const docker = skill("Docker", "unknown");
    const ts = skill("TypeScript", "demonstrated", 1);
    const p = profileOf(docker, ts);
    expect(findAskableSkill(p, docker.id)?.name).toBe("Docker");
    expect(findAskableSkill(p, ts.id)).toBeNull();
    expect(findAskableSkill(p, uuid())).toBeNull();
  });
});

describe("adaptive session", () => {
  const q = (name: string): InterviewQuestion => ({
    id: questionIdFor(uuid()),
    skillName: name,
    reason: "unknown",
    prompt: `Have you used ${name}?`,
  });

  it("'I've used it' is followed by exactly one follow-up asking for an example, then moves on", () => {
    let s: InterviewSession = startSession([q("Docker"), q("Go")]);
    expect(currentStep(s)).toMatchObject({ kind: "question", question: { skillName: "Docker" } });

    s = chooseAnswer(s, "used");
    const step = currentStep(s);
    expect(step).toMatchObject({ kind: "follow-up", question: { skillName: "Docker" } });
    expect(step?.kind === "follow-up" && step.prompt).toMatch(/example/i);
    expect(step?.kind === "follow-up" && step.prompt).toMatch(/Docker/);

    s = completeFollowUp(s);
    expect(currentStep(s)).toMatchObject({ kind: "question", question: { skillName: "Go" } });
  });

  it("the follow-up can be cancelled: back to the same question, nothing skipped", () => {
    let s = startSession([q("Docker"), q("Go")]);
    s = cancelFollowUp(chooseAnswer(s, "used"));
    expect(currentStep(s)).toMatchObject({ kind: "question", question: { skillName: "Docker" } });
    expect(s.skipped).toEqual([]);
    // Cancelling when no follow-up is open changes nothing.
    expect(cancelFollowUp(s)).toEqual(s);
  });

  it("other choices move straight to the next question without a follow-up", () => {
    for (const choice of ["little", "none", "skip"] as const) {
      const s = chooseAnswer(startSession([q("Docker"), q("Go")]), choice);
      expect(currentStep(s)).toMatchObject({ kind: "question", question: { skillName: "Go" } });
    }
  });

  it("a skipped skill is not asked again in the same session", () => {
    const docker = q("Docker");
    let s = startSession([docker, q("Go")]);
    s = chooseAnswer(s, "skip");
    expect(s.skipped).toEqual([docker.id]);
    s = chooseAnswer(s, "little");
    expect(currentStep(s)).toBeNull();
    // Restarting with the same questions still leaves the skipped one out.
    const again = startSession([docker], s.skipped);
    expect(currentStep(again)).toBeNull();
  });

  it("finishes after the last question and never exceeds the limit", () => {
    const many = Array.from({ length: 12 }, (_, i) => q(`S${i}`));
    let s = startSession(many);
    let asked = 0;
    while (currentStep(s)) {
      asked += 1;
      s = chooseAnswer(s, "little");
    }
    expect(asked).toBe(INTERVIEW_LIMITS.maxQuestions);
  });
});

describe("answer → proposal", () => {
  it("'I've used it' proposes the example as evidence and self-reported, never demonstrated", () => {
    expect(proposalFor("used", "  Ran our CI builds in Docker  ")).toEqual({
      proposedStatus: "self-reported",
      proposedEvidence: "Ran our CI builds in Docker",
    });
  });

  it("'I know a little' proposes self-reported with no evidence", () => {
    expect(proposalFor("little", "")).toEqual({ proposedStatus: "self-reported" });
  });

  it("'I don't have this skill' proposes confirmed-gap (explicit user choice)", () => {
    expect(proposalFor("none", "")).toEqual({ proposedStatus: "confirmed-gap" });
  });

  it("skip proposes nothing: no status change and never confirmed-gap", () => {
    expect(proposalFor("skip", "")).toBeNull();
    expect(proposalFor("skip", "I don't have this skill")).toBeNull();
  });

  it("no choice other than 'none' can propose confirmed-gap, and none propose demonstrated", () => {
    for (const choice of ["used", "little", "skip"] as const) {
      expect(proposalFor(choice, "example")?.proposedStatus).not.toBe("confirmed-gap");
    }
    for (const choice of ["used", "little", "none", "skip"] as const) {
      expect(proposalFor(choice, "example")?.proposedStatus).not.toBe("demonstrated");
    }
  });
});

describe("validateAnswerInput", () => {
  const qid = "skill:00000000-0000-4000-8000-000000000001";

  it("accepts each server-side choice", () => {
    expect(validateAnswerInput({ questionId: qid, choice: "used", answer: " Built X " })).toEqual({
      ok: true,
      value: { questionId: qid, choice: "used", answer: "Built X" },
    });
    expect(validateAnswerInput({ questionId: qid, choice: "little" })).toMatchObject({
      ok: true,
      value: { choice: "little", answer: "" },
    });
    expect(validateAnswerInput({ questionId: qid, choice: "none" })).toMatchObject({ ok: true });
  });

  it("requires example text for 'I've used it'", () => {
    const r = validateAnswerInput({ questionId: qid, choice: "used", answer: "   " });
    expect(r).toMatchObject({ ok: false, fields: { answer: expect.stringMatching(/example/i) } });
    expect(validateAnswerInput({ questionId: qid, choice: "used" }).ok).toBe(false);
  });

  it(`limits the answer to ${INTERVIEW_LIMITS.maxExampleChars} characters`, () => {
    const max = "x".repeat(INTERVIEW_LIMITS.maxExampleChars);
    expect(validateAnswerInput({ questionId: qid, choice: "used", answer: max }).ok).toBe(true);
    const r = validateAnswerInput({ questionId: qid, choice: "used", answer: max + "x" });
    expect(r).toMatchObject({ ok: false, fields: { answer: expect.stringMatching(/1000/) } });
  });

  it("rejects bad choices, skip (handled in the browser), and bad question ids", () => {
    expect(validateAnswerInput({ questionId: qid, choice: "demonstrated" }).ok).toBe(false);
    expect(validateAnswerInput({ questionId: qid, choice: "skip" }).ok).toBe(false);
    expect(validateAnswerInput({ questionId: "", choice: "none" }).ok).toBe(false);
    expect(validateAnswerInput({ questionId: 5, choice: "none" }).ok).toBe(false);
    expect(validateAnswerInput({ questionId: "x".repeat(101), choice: "none" }).ok).toBe(false);
    expect(validateAnswerInput({ questionId: qid, choice: "none", answer: 7 }).ok).toBe(false);
    expect(validateAnswerInput(null).ok).toBe(false);
    expect(validateAnswerInput([]).ok).toBe(false);
  });
});

describe("validateDecisionInput", () => {
  it("accepts accepted / rejected only", () => {
    expect(validateDecisionInput({ decision: "accepted" })).toEqual({
      ok: true,
      value: "accepted",
    });
    expect(validateDecisionInput({ decision: "rejected" })).toEqual({
      ok: true,
      value: "rejected",
    });
    expect(validateDecisionInput({ decision: "pending" }).ok).toBe(false);
    expect(validateDecisionInput({}).ok).toBe(false);
    expect(validateDecisionInput("accepted").ok).toBe(false);
  });
});

describe("applyInterviewAnswer", () => {
  const evId = "00000000-0000-4000-8000-0000000000ee";

  it("'used' adds the example as evidence and makes an unknown skill self-reported", () => {
    const docker = skill("Docker", "unknown");
    const r = applyInterviewAnswer(
      profileOf(docker),
      {
        skillId: docker.id,
        choice: "used",
        proposedStatus: "self-reported",
        proposedEvidence: "Ran CI in Docker",
      },
      evId,
    );
    expect(r).toEqual({
      ok: true,
      value: profileOf({
        ...docker,
        status: "self-reported",
        evidence: [{ id: evId, text: "Ran CI in Docker" }],
      }),
    });
  });

  it("'used' keeps a skill that became demonstrated meanwhile demonstrated", () => {
    const ts = skill("TypeScript", "demonstrated", 1);
    const r = applyInterviewAnswer(
      profileOf(ts),
      {
        skillId: ts.id,
        choice: "used",
        proposedStatus: "self-reported",
        proposedEvidence: "Another project",
      },
      evId,
    );
    expect(r.ok && r.value.skills[0]).toMatchObject({ status: "demonstrated" });
    expect(r.ok && r.value.skills[0].evidence).toHaveLength(2);
  });

  it("'little' makes an unknown skill self-reported without adding evidence", () => {
    const go = skill("Go", "unknown");
    const r = applyInterviewAnswer(
      profileOf(go),
      { skillId: go.id, choice: "little", proposedStatus: "self-reported" },
      evId,
    );
    expect(r).toEqual({ ok: true, value: profileOf({ ...go, status: "self-reported" }) });
  });

  it("'none' confirms the gap the user stated", () => {
    const rust = skill("Rust", "self-reported");
    const r = applyInterviewAnswer(
      profileOf(rust),
      { skillId: rust.id, choice: "none", proposedStatus: "confirmed-gap" },
      evId,
    );
    expect(r.ok && r.value.skills[0].status).toBe("confirmed-gap");
  });

  it("fails (nothing applied) when the skill is no longer in the profile", () => {
    const r = applyInterviewAnswer(
      profileOf(),
      { skillId: uuid(), choice: "little", proposedStatus: "self-reported" },
      evId,
    );
    expect(r).toMatchObject({
      ok: false,
      error: expect.stringMatching(/no longer in your profile/i),
    });
  });

  it("never sets confirmed-gap unless the stored choice was 'none'", () => {
    const go = skill("Go", "unknown");
    const tampered = applyInterviewAnswer(
      profileOf(go),
      { skillId: go.id, choice: "little", proposedStatus: "confirmed-gap" },
      evId,
    );
    expect(tampered.ok).toBe(false);
  });
});
