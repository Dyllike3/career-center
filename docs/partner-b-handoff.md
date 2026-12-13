# Partner B Handoff

Self-contained guide for **Partner B** and for an AI coding agent working for
Partner B. It assumes no access to Partner A's earlier conversations. Written
by Partner A (with Claude Code) on 2026-12-12.

**How to read status labels:** **[verified]** means built and checked by
automated tests in this repo, with evidence under `evidence/p3/`.
**[unverified]** means code exists but has not run against the real external
service. **[planned]** means agreed design with no code yet. **[proposed]**
means a suggestion that Partner B must confirm.

---

## 1. Product vision and differentiating features

Career Center is an **evidence-based career planning app** for job seekers. It
records what a person can do and what backs it up, compares that with target
jobs, and helps plan what to do next.

What makes it different:

- **Four honest skill statuses:** `demonstrated` (has evidence),
  `self-reported`, `confirmed-gap` (only when the user explicitly says so), and
  `unknown`.
- **Missing evidence is not missing ability.** Absence of data is `unknown`,
  never a gap. Every feature must keep this rule.
- **AI proposes, the human decides.** AI output (from resumes, job descriptions,
  interviews) is validated and shown as proposals. Nothing is saved until the
  user selects it. AI never proposes `confirmed-gap`. It may propose
  `demonstrated` only with a verbatim quote from the user's own document.
- **Workflow:** Career Profile → Target Job → Gap Analysis → Adaptive Interview
  → Portfolio recommendations → Planner → Application Tracker.

Full requirements: [`product-requirements.md`](product-requirements.md) (F1–F12).

## 2. Original P3 requirements and scoring priorities

The rubric (200 points) is summarized in [`p3-rubric.md`](p3-rubric.md). Live
status per item is in [`p3-checklist.md`](p3-checklist.md). Highest-value
items that still need Partner B:

| Points area | What B unlocks |
| --- | --- |
| CI/CD and Production (35) | Almost all of it: GitHub Actions pipeline, security gates, AI PR review, Vercel deploys. |
| Claude Code Mastery (55) | Second skill + its iteration, custom agent(s), B's own skill usage, worktree use, PR reviews. |
| Pair Process (25) | Human PR reviews of A's work, B's standups, balanced contributions. |
| Testing and TDD (30) | A third RED→GREEN→REFACTOR feature (one of B's). |

Open questions for the professor: **Q1** (do distinct feature areas satisfy
"two user roles"?) and **Q2** (the course's definition of C.L.E.A.R.). Do not
invent either answer.

## 3. Current repository state and verified work

Branches (all **local** to Partner A's machine until the user pushes them; see §14):

| Branch | Contents | Status |
| --- | --- | --- |
| `main` | Homework project (T1 profile, T2 gap analysis, skill V1/V2, Playwright MCP). | published |
| `p3/1-planning-contracts` | Planning docs, `src/lib/contracts.ts`, modular `CLAUDE.md`, hooks, skill V3. | local |
| `p3/2-auth-profile-db` | Auth, user isolation, server-persisted profile, Supabase migration (TDD). Contains p3/1. | local |
| `p3/3-resume-import` | AI Resume Import (TDD). Contains p3/2. | local |
| `p3/4-adaptive-interview` | T6 spec only (`docs/tasks/T6-adaptive-interview.md`). | local, not started |
| `p3/7-partner-b-handoff` | This document, checklist, README. Based on p3/3. | local |

Verified at commit `c465d7a` (`p3/3-resume-import`):
- 222 unit, integration, and component tests pass, with **87.2 % line coverage**.
- 9 Playwright E2E tests pass, including two-user isolation.
- Typecheck and lint are clean.
- Source: `evidence/p3/tdd/issue-3-resume-import/04-after-review-fixes.txt`.

| Feature | Status |
| --- | --- |
| Sign up / sign in / sign out, route guard (`src/proxy.ts`) | [verified] with the memory backend; Supabase path [unverified] |
| Server-persisted Career Profile, isolation per user | [verified] memory; Supabase + RLS [unverified] |
| AI Resume Import (`/resume-import`) | [verified] with the deterministic fake LLM; real Anthropic provider **not enabled** (dependency awaiting approval) |
| App shell + nav | [verified] |
| Gap Analysis (`/gap-analysis`) | **Homework version**: reads the server profile, but the target role is stored in `localStorage`. The production version is B's (#12). |
| Adaptive Interview | [planned] (A, #4) |
| Everything in §6 | [planned] / [proposed] for B |

## 4. Architecture and database schema

Read [`architecture.md`](architecture.md) (Mermaid diagram, layers, decisions
D1–D7) and [`database-schema.md`](database-schema.md).

Summary:
- **Stack:** one Next.js 16 App Router app (React 19, TypeScript strict).
- **Request flow:** the browser calls only our route handlers. Route handlers
  resolve the user, validate input, and call a service.
- **Services:** they use pure domain logic in `src/lib/`, a repository in
  `src/server/db/`, and an `LlmClient` in `src/server/llm/`.
- **Backends:**
  - `CAREER_CENTER_BACKEND=memory` uses in-process storage plus a dev
    sign-in form. Tests and E2E use it. It is refused in production and on
    Vercel.
  - `supabase` uses Supabase Postgres and Auth via `@supabase/ssr`.
- **Profile storage:** each user's profile is saved as a whole document with
  the `replace_profile(jsonb)` RPC, in one transaction.
- **Migrations:** A owns `0001_profile` (built) and `0002_interview` (planned).
  **B owns the `0010+`, `0020+`, and `0030+` ranges.**
- **RLS on every table:** policies use `(select auth.uid()) = user_id`, with
  one policy per operation, `to authenticated`.

**Next.js 16 is not the Next.js in most training data.** `middleware` is now
`src/proxy.ts`, and `searchParams` and `params` are Promises. Read
`node_modules/next/dist/docs/` before writing framework code.

## 5. Shared API contracts

- **Types:** [`src/lib/contracts.ts`](../src/lib/contracts.ts) covers
  `TargetJob`, `JobRequirement`, `GapAnalysisResult`, `CareerRecommendation`,
  `ActionPlan`, `ApplicationRecord`, and more. Changing it needs **both
  partners' review**.
- **Endpoints:** [`api-contracts.md`](api-contracts.md).
  - Envelope: `{ data }` or `{ error: { code, message, fields? } }`.
  - A's endpoints are built. B's endpoints are [proposed]. Confirm or change
    them in your first PR.
- **Server helpers B should reuse** (in `src/server/`):
  - `withUser(handler)`: 401 if signed out. The user comes only from the session.
  - `readJson(request, maxBytes)`: JSON content type required, size limit.
  - `ok(data)` / `fail(status, code, message, fields?)`.
  - `getProfileService(user)`: `.load()` and `.update(fn)`, re-validated.
    Read the profile server-side with this; don't call `/api/profile`.
  - `getLlmClient().completeJson({...})`, then validate the output with a pure
    validator. Follow the resume-import pattern in `src/lib/resumeImport.ts`:
    - wrap the document as data and neutralize closing tags;
    - use a JSON schema;
    - check verbatim quotes;
    - reject `confirmed-gap`.

    For JD extraction, add a `task` value (e.g. `"jd-extraction"`) to
    `JsonCompletionRequest` and a fake response in `src/server/llm/fake.ts`.
- **Test helpers:**
  - `src/test/cookies.ts`: mocks `next/headers`.
  - `resetMemoryBackend()`.
  - `setLlmClientForTests(...)`.
  - `e2e/helpers.ts`: `signIn`, `testEmail`.

## 6. Partner B's responsibilities and suggested task order

Reserved for B (Partner A must not build these). Specs and acceptance criteria
are in [`issue-plan.md`](issue-plan.md) #10–#17, and ownership is in
[`team-ownership.md`](team-ownership.md).

Suggested order:
1. **#16 CI/CD first.** GitHub Actions running lint, typecheck,
   `npm run test:coverage` (≥ 70 % gate), `npm run test:e2e` (memory backend,
   fake LLM), and `npm audit`. Then add SAST, AI PR review, and a secrets
   scanner. Every later PR benefits.
2. **Review A's PRs** (human review + C.L.E.A.R.). This is required for A's
   work to merge.
3. **#10 Job Center** (migration `0010_jobs`, `/jobs`, CRUD routes with
   isolation tests).
4. **#11 JD requirement extraction** (AI proposal → user confirms). A good
   TDD candidate.
5. **#12 Production Gap Analysis** per target job, reusing
   `src/lib/gapAnalysis.ts` (homework T2 logic, unit-tested). It feeds A's
   interview later.
6. **#17 `/review-pr` skill and reviewer/security sub-agent** in
   `.claude/agents/`. Iterate the skill once from real use (record
   observations like `docs/skill-iteration.md`).
7. **Sprint 2 (P1):** #13 Portfolio recommendations, #14 Planner, #15
   Application Tracker. Cut P1 items only by agreement, never silently.

Decisions waiting for you (from `team-ownership.md`):
- B table and endpoint designs.
- Which B feature gets TDD.
- F10–F12 scope.
- Sprint dates.
- Standup location.
- Second skill name.
- Demo and blog split.

## 7. How to clone and configure

```bash
git clone https://github.com/Dyllike3/career-center.git
cd career-center
git fetch origin            # after Partner A has pushed the p3/* branches
git switch p3/7-partner-b-handoff   # or main, once A's PRs are merged
npm ci
npx playwright install chromium
npx next typegen            # route types; typecheck needs them on a fresh clone
cp .env.example .env.local  # leave it empty for local dev (memory backend + fake LLM)
npm run dev                 # http://localhost:3000, sign in with any email + 8+ char password
```

Requirements: Node.js 20+ (developed on 24), npm, Chrome (for Playwright MCP).

## 8. Environment variables and safe credential setup

Names only. Values go in `.env.local` (gitignored) or the Vercel/GitHub UI,
**never in git, issues, logs, screenshots, or prompts**:

| Variable | Scope | Notes |
| --- | --- | --- |
| `CAREER_CENTER_BACKEND` | server | `supabase` or `memory`. Default: `supabase` if `NEXT_PUBLIC_SUPABASE_URL` is set. |
| `NEXT_PUBLIC_SUPABASE_URL` | public | Public by design; RLS protects the data. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | public | The *publishable* key. Never use the service-role key in the app. |
| `LLM_PROVIDER` | server | `anthropic` or `fake`. Default: `anthropic` if `ANTHROPIC_API_KEY` is set. |
| `ANTHROPIC_API_KEY` | server | Server-only. Never prefix with `NEXT_PUBLIC_`. Paid. Needs the user's approval. |
| `ANTHROPIC_MODEL` | server | Optional override. |
| `CAREER_CENTER_ALLOW_TEST_BACKENDS` | server | Only for a local `next build && next start` test run. Never on Vercel. |

Manual production setup (issue #5, **not done**; needs a human with accounts,
free tiers only):

1. **Supabase:**
   1. Create a free project.
   2. In *SQL Editor*, run `supabase/migrations/0001_profile.sql`.
   3. Run `supabase/tests/rls_isolation.sql` and save its output to
      `evidence/p3/deploy/`.
   4. In *Authentication → Providers*, keep Email enabled.
   5. Set *Site URL* to the Vercel URL.
2. **Vercel:**
   1. Import the GitHub repo.
   2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
      in *Project Settings → Environment Variables*. Leave `LLM_PROVIDER`
      unset until the Anthropic provider is enabled and approved.
   3. Deploy a preview.
3. **Check on the deployed URL:** sign up → add a skill → reload → sign out →
   sign in as a second user, who must not see the first user's skill. Record
   the result as evidence.
4. **GitHub secrets for CI (B, #16):** add them in the repo settings UI only.

## 9. Using the existing Claude Code skill and MCP

- **Project memory:** `CLAUDE.md` auto-loads and `@imports` the architecture,
  conventions, testing, security, and workflow modules. Your Claude Code
  session follows the same rules.
- **Skill `/implement-feature <task-id|#issue>`** (V3,
  `.claude/skills/implement-feature/SKILL.md`):
  - It runs only when a human types it.
  - It goes through:
    - ownership check
    - spec
    - branch/worktree
    - TDD commits (RED → GREEN → REFACTOR, with evidence files)
    - validation
    - security criteria
    - an independent sub-agent review
    - a PR draft
  - It stops before pushing. B may use it for B's issues.
- **Hooks** (`.claude/settings.json`; details in `docs/claude-workflow.md`):
  - They block edits to `.env*`, archived evidence, and `package-lock.json`.
  - They block `git push`, commits on `main`, and history rewrites. The human
    runs pushes.
  - They lint every edited file.
  - Run `node .claude/hooks/test-hooks.mjs` to self-test (20 cases).
- **Playwright MCP** (`.mcp.json`):
  1. Approve it once per machine (`/mcp` → "Use this MCP server").
  2. Run `node scripts/mcp-handshake.mjs` to check it.
  3. Copy screenshots worth keeping from `.playwright-mcp/` (scratch) into
     `evidence/p3/`.

## 10. Branches and worktrees

- One branch per issue: `p3/<n>-<slug>`.
- Never commit to `main`; merge only through reviewed PRs.
- Parallel features go in sibling worktrees:

```bash
git worktree add ../career-center-wt/<slug> -b p3/<n>-<slug> <base-branch>
cd ../career-center-wt/<slug> && npm ci
```

- Run one Claude Code session per worktree.
- Log the commands in `evidence/p3/worktrees/log.md`. Append your own section;
  don't edit A's.
- Remove a worktree with `git worktree remove` after its branch merges.
- Note: the lint hook only lints files under the main checkout, so run
  `npm run lint` inside worktrees.

## 11. TDD, PR review, C.L.E.A.R., and AI disclosure

- **TDD** (`docs/testing.md`):
  1. Write tests from the acceptance criteria and run them.
  2. Save the failing output to `evidence/p3/tdd/<feature>/01-red.txt`.
  3. Commit `test(x): RED …`.
  4. Implement, then commit `feat(x): GREEN …` with `02-green.txt`.
  5. Commit `refactor(x): …` with `03-refactor.txt`.

  Never squash these commits. Never fake a RED commit after the fact.
- **Every PR** follows `.github/pull_request_template.md` and includes:
  - acceptance criteria checklist
  - test evidence
  - security criteria SA1–SA8 (`docs/security.md`)
  - an **independent AI review** from a separate context, saved in
    `evidence/p3/reviews/`
  - **AI disclosure**: estimated AI % of the work, tools used, and what the
    human actually reviewed
  - a **human review by the other partner**. An AI review never replaces it.
- **C.L.E.A.R.:** paste the course's definition into `docs/conventions.md`
  (placeholder there) and use it as the review comment structure. Until then,
  do not guess the expansion.

## 12. Sprints and standups

- Sprints are in `docs/sprints/sprint-1/` and `sprint-2/`. Each has
  `planning.md`, `standups.md`, and `retrospective.md`. Sprint 1's dates are
  provisional (2026-12-12 → 13). Confirm or change them.
- Each partner writes **at least 3 async standups per sprint**, in their own
  words: yesterday, today, blockers. Partner B's entries are empty on purpose.
  Nobody writes the other partner's standups, reviews, or reflections.
- Both partners do the planning and retrospective.

## 13. Run and verify

| Purpose | Command |
| --- | --- |
| Dev server | `npm run dev` |
| Typecheck | `npm run typecheck` (runs `next typegen` first) |
| Lint | `npm run lint` |
| Unit + integration + component | `npm test` |
| Coverage | `npm run test:coverage` (v8, `coverage/`) |
| E2E | `npm run test:e2e` (own dev server on :3100, memory backend, fake LLM) |
| Build | `npm run build` |
| Hook self-test | `node .claude/hooks/test-hooks.mjs` |
| MCP check | `node scripts/mcp-handshake.mjs` |

Manual smoke test:
1. Sign in at `/login` with any email and an 8+ character password.
2. Go to `/resume-import`.
3. Paste the fictional resume from `src/lib/fixtures/resumes.ts`.
4. Click **Extract skills**, untick one skill, and click **Add selected
   skills to profile**.
5. Open `/profile`. Only the ticked skills should appear.

Use fictional data only.

## 14. Known blockers and incomplete features

- **Not pushed yet.** Partner A's user must push the `p3/*` branches and
  open the PRs (Claude is not allowed to). Suggested PR order, each targeting
  `main` after the previous one merges:
  1. p3/1
  2. p3/2
  3. p3/3
  4. p3/7
  5. p3/4 (later)
- **No deployment.** Supabase and Vercel are not set up (§8). The
  Supabase/RLS code paths are covered only by mocked unit tests.
- **Real AI is not enabled.** Using `@anthropic-ai/sdk` needs the user's
  approval for a new dependency and for paid API use. Until then the
  `anthropic` provider returns `503 ai_unavailable`, and dev/test use the fake.
- **Gap Analysis** is still the homework version (target role in
  `localStorage`). B replaces it (#12).
- **Adaptive Interview** (#4) is not built. Spec is ready on
  `p3/4-adaptive-interview`.
- **Experiences & Projects UI** (#6, P1) is not built. The schema exists.
- **Open items:**
  - Q1 (roles vs feature areas).
  - Q2 (C.L.E.A.R. definition).
  - H1 (Slack `#projects` approval evidence, not claimed).
  - H2 (Canvas deadline; working deadline Tue 2026-12-15 PT).
- **Profile saves are last-write-wins** (no optimistic locking; decision D4).
- **Small known issues:**
  - The ESLint config doesn't ignore `coverage/`, so lint shows 2 warnings
    right after a coverage run.
  - Prettier is not configured yet (decide in #16).

## 15. Initialization prompt for Partner B's Claude Code session

Paste this into a new Claude Code session started in your clone of the repo:

```
You are my AI pair for Career Center P3. I am Partner B. Before doing anything:

1. Read CLAUDE.md (it imports docs/architecture.md, conventions.md, testing.md,
   security.md, claude-workflow.md), then docs/partner-b-handoff.md,
   docs/team-ownership.md, docs/issue-plan.md (#10–#17), docs/api-contracts.md,
   docs/database-schema.md, and docs/p3-checklist.md.
2. Run: git status, git branch -a, npm ci (if needed), npx next typegen,
   npm run typecheck, npm run lint, npm test, npm run test:e2e. Report the real
   results; do not invent output.
3. Summarize: what is verified, what is unverified, and what is mine.

Rules:
- My scope is Partner B's: Job Center, JD extraction, production Gap Analysis,
  Portfolio, Planner, Application Tracker, CI/CD + security gates, the second
  skill (/review-pr) and reviewer/security sub-agents. Do not build Partner A's
  features (auth, profile, resume import, adaptive interview).
- Shared files (src/lib/contracts.ts, docs/api-contracts.md,
  docs/database-schema.md) change only in PRs both partners review.
- My migrations use the 0010+/0020+/0030+ ranges, with RLS
  ((select auth.uid()) = user_id) and an isolation test for every new table.
- Domain rules: missing evidence is never a confirmed gap; AI output is a
  proposal until I confirm it; never invent experience or evidence.
- One branch per issue (p3/<n>-<slug>), worktrees for parallel work, TDD with
  separate RED/GREEN/REFACTOR commits and evidence files under evidence/p3/.
- Ask me before: pushing, opening/merging PRs, creating GitHub issues, changing
  repo settings, adding dependencies, or anything paid. Never commit secrets.
- Never write Partner A's standups, reviews, or reflections, and never claim
  Partner A's approval.

Start by proposing a plan for issue #16 (CI/CD), then wait for my go-ahead.
```
