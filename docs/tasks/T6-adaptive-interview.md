# T6 — Adaptive Career Interview

**Status:** Implemented on this branch by `/implement-feature T6` (2026-12-13);
evidence in `evidence/p3/skills/T6/`. Issue #4, Partner A, TDD. Branch
`p3/4-adaptive-interview` (worktree `../career-center-wt/adaptive-interview`).
Intended to be implemented by the user invoking `/implement-feature T6`
(skill V3), so the run is genuine skill-usage evidence.
Depends on: #2 (auth + server-persisted profile). Optional input from
Partner B's Gap Analysis (F9) once it exists. Not needed now.

## Goal

Help the user fill in what the profile does not yet show. The interview asks
short, targeted questions about skills that are `unknown` or `self-reported`
without evidence. The user's answers become **proposed** status and evidence
changes. Nothing changes in the profile until the user accepts a specific
proposal. Missing information is never treated as a gap.

## User stories

- As a user, I am asked about my unproven and unknown skills, most important first.
- As a user, I can answer in my own words, skip a question, or say I don't
  have the skill.
- As a user, I can review what each answer would change and accept or reject it.
- As a user, my pending answers survive a page refresh.

## Question selection (deterministic, no LLM required)

Candidates come from the signed-in user's profile:

| Profile state | Reason | Priority |
| --- | --- | --- |
| `unknown` | `unknown` | 1 |
| `self-reported` with no evidence | `unproven` | 2 |
| `demonstrated`, `confirmed-gap`, or self-reported **with** evidence | not asked | — |

Ties are broken by profile order. **Adaptive** means the next question depends
on earlier answers:
- An answer of "I've used it" is followed by one follow-up question asking for
  a concrete example (the evidence) before moving on.
- A skipped skill is not asked again in the same session.
- At most 10 questions per session.

Question text comes from templates, e.g. "Have you used Docker? If so, tell us
where and what you did with it." An LLM rephrasing step is optional and out of
scope until the Anthropic provider is enabled.

## Answers → proposals

Each question offers four explicit choices:
1. **I've used it**, plus free text (≤ 1000 chars; decided 2026-12-13 during
   the skill run, see below). Proposes adding the text as
   evidence and keeping or setting `self-reported`. The proposal never sets
   `demonstrated` (`InterviewAnswer.proposedStatus` excludes it). Once the
   evidence is saved, the user can mark the skill Demonstrated on the Profile
   page, which the domain allows because evidence now exists.
2. **I know a little / no example yet.** Proposes `self-reported` with no evidence.
3. **I don't have this skill.** Proposes `confirmed-gap`. Allowed because the
   user states it explicitly. It still needs the separate accept step.
4. **Skip.** Proposes nothing; status stays as it is (an `unknown` skill stays `unknown`).

No AI ever proposes `confirmed-gap`. Only choice 3, made by the user, can.

## Acceptance criteria

1. An Interview page (`/interview`) is reachable from the nav and requires sign-in.
2. Questions are generated from the signed-in user's profile only, following
   the selection table; skills already demonstrated, or with evidence, are not asked about.
3. An empty profile, or one with nothing to ask, shows a helpful empty state
   linking to Profile and Resume Import.
4. Each answer choice creates the proposal described above with
   `decision: "pending"`. The profile is unchanged (test).
5. "I've used it" triggers exactly one follow-up asking for an example.
6. Skipping never changes a status and never produces `confirmed-gap` (dedicated test).
7. The user can accept or reject each pending proposal. Accept applies it via
   `ProfileService.update` (re-validated). Reject leaves the profile unchanged.
8. Pending proposals persist across refresh (server-side, per user).
9. User isolation: user B cannot read or decide user A's answers (route-level test).
10. Answer text is validated (required for choice 1, ≤ 1000 chars). Invalid input → `400`.
    *Changed from 4000 on 2026-12-13 (user decision in the skill run): accepted
    text becomes profile evidence, whose limit is 1000 characters, so a longer
    answer could never be accepted.*
11. Unit tests cover selection, adaptivity, and answer→proposal mapping.
    Integration tests cover routes. One Playwright E2E covers
    profile → interview → accept → profile shows evidence.

**Security:** SA1, SA2, SA3, SA4, SA7. A migration `0002_interview.sql` with RLS
is written to match `docs/database-schema.md`. Applying it is part of #5 and
stays unverified until then.

## API (from `docs/api-contracts.md`, may be refined in Phase 3 of the skill)

| Method | Path | Body → Response |
| --- | --- | --- |
| `POST` | `/api/interview/questions` | `{}` → `{ questions: InterviewQuestion[] }` |
| `POST` | `/api/interview/answers` | `{ questionId, choice, answer? }` → `InterviewAnswer` |
| `POST` | `/api/interview/answers/:id/decision` | `{ decision }` → `{ profile }` |

Adding `choice` to the request is a contract refinement. Note it in the PR for
Partner B's review (shared file).

## Non-goals

- LLM-generated questions or answer interpretation (needs the Anthropic
  provider; record it as a follow-up).
- Using a target job's requirements (wait for Partner B's F9 API).
- Voice input, scoring, or ranking the user.

## How to run (user)

From the worktree, start Claude Code and invoke the skill:

```
cd E:\career-center-wt\adaptive-interview
claude
/implement-feature T6
```
