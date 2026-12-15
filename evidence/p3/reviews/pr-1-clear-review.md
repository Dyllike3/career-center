# PR 1 (`p3/1-planning-contracts`): independent AI review (C.L.E.A.R.)

- **Workflow step:** REVIEW (WRITE → **REVIEW** → REVISE → HUMAN REVIEW).
- **Reviewer:** a separate general-purpose sub-agent with a fresh context. It
  was given only the diff (`main..p3/1-planning-contracts`, evidence excluded),
  a description of the PR, the project rules, and read-only access. It was not
  given the writer's conclusions.
- **Date:** 2026-12-12. **Reviewed commit:** `c99522e`.
- First review written with the course's C.L.E.A.R. headings, which were
  resolved the same day.
- This is an AI review. **Partner B's human review is still required.**

## Review (verbatim)

## Independent review: PR p3/1-planning-contracts (planning docs, contracts, hooks, skill V3)

I read the diff and the PR branch files. I changed nothing and ran no tests or hooks.

### C — Context
1. **minor**: `CLAUDE.md` (diff line 793-795) says all of `docs/skill-versions/` is historical. But `protect-files.mjs:145` only protects `v[12]`, and this PR adds `docs/skill-versions/v3/`. Once V4 exists, the agent could edit the archived V3 copy without being stopped. Fix: change the pattern to `/^docs\/skill-versions\//`, and add a new version folder through a normal reviewed commit.
2. **nit**: `docs/claude-workflow.md` says the lint hook covers `.ts/.tsx/.js/.mjs`. The script (`lint-changed.mjs:84`) also covers `jsx` and `cjs`. Make the doc match the code.
3. Otherwise none. The layering, the Partner B "proposed" status, and the empty sprint and standup templates (no entries written for either partner) fit the conventions. The historical evidence and v1/v2 folders are unchanged (empty `git diff --stat`).

### L — Logic
1. **major**: `src/lib/contracts.ts:2373`. `proposedStatus?: Exclude<SkillStatus, "demonstrated">` still allows `"confirmed-gap"`. CLAUDE.md, security.md SA4 and api-contracts all say AI never proposes `confirmed-gap`. Scenario: the T6 interview LLM turns "I haven't used Kubernetes" into a pending `confirmed-gap` proposal, and the type accepts it. Fix: use `Exclude<SkillStatus, "demonstrated" | "confirmed-gap">`, or make confirming a gap a separate action the user starts. The resume-import contract (diff line 932) already does this correctly.
2. **minor**: api-contracts (diff line 949) uses `POST /api/interview/answers/:id/decision`, but `InterviewAnswer` has no `id` field, only `questionId`. Fix: add `id: string`, or change the route to key on `questionId`.
3. **minor**: `guard-bash.mjs:48-60` checks the branch the session is on before the command runs. `git checkout main && git merge p3/x` (or `git switch main; git commit ...`) passes, because HEAD is still the feature branch when the check runs. `git -C <path> commit` is also not caught. Fix: block any command that switches to main/master and then commits or merges in the same command, and handle `-C`.
4. **minor**: The `git\s+push` pattern (`:29`) misses `git -c k=v push`, `git -C . push` and aliases. History-rewrite commands are only partly covered: `git checkout -- .`, `git restore`, `git clean -fd`, `git branch -D` and `git update-ref` all pass.
5. **nit**: The `--force|-f` branch at `:31` can never fire, because `:29` already blocks every push.
6. **minor (false positives)**: The regexes test the whole command string. `git commit -m "docs: never git push"` is blocked as a push, and `grep -rn "git reset --hard" docs/` is blocked as a history rewrite. Fix: strip quoted strings before testing, or accept this and document it.

### E — Evidence
1. **minor**: `test-hooks.mjs` has 20 cases, and they do exercise real exit codes, including allow cases and a probe lint failure. Untested rules: commit or merge on main (depends on the branch; untestable as written), `--amend`, `rebase`, `filter-branch`, `gh pr merge`, key/cert files, `NotebookEdit`'s `notebook_path`, Windows absolute paths, and the false-positive cases in L6. Fix: add these cases. For the main-branch rule, take the branch from a `GUARD_BRANCH` environment variable so a test can set it.
2. **minor**: Nothing in `package.json` runs `test-hooks.mjs` (no npm script or CI step), so it can quietly stop working. Fix: add `"test:hooks"`.
3. **minor**: The lint probe expects `no-explicit-any` to be an error, which depends on the ESLint config. The probe file is written into `src/` while the suite runs, so a dev server or Vitest watcher running at the same time could pick it up. Put a comment on that expectation, or write the probe somewhere ESLint covers but watchers ignore.
4. `contracts.ts` is types only, which is fine. `profile.ts` on the branch does export `Evidence/Profile/Skill/SkillStatus`. Typecheck output was not in the diff (evidence/ was excluded), so I could not confirm it passes.

### A — Architecture
1. No new dependencies. The hooks use only Node built-ins and call the ESLint already installed under `node_modules`.
2. **nit**: `ApiResponse<T> = {data}|{error}` has no discriminant field. Narrowing with `"error" in r` works. Adding `ok: true/false` would match the existing `Result<T>` type.
3. **minor**: `lint-changed.mjs:100` treats only exit 1 as failure. ESLint exit 2 (config crash) and a timeout (`status === null`) count as a pass. Fix: report status 2 or null to stderr as a warning, without blocking.

### R — Risk
1. **major**: The hooks do not protect themselves. `protect-files.mjs` does not cover `.claude/settings.json` or `.claude/hooks/**`, so one agent `Edit` can remove or weaken every guard. Fix: block both paths, or require the user's approval for them.
2. **major (known limitation, not documented)**: `protect-files` only runs on Edit, Write, MultiEdit and NotebookEdit. Bash can still write protected files: `sed -i`, `echo > evidence/skill-v1/x`, `cp`, `git checkout <rev> -- evidence/...`. Fix: add a write-target check for protected paths to `guard-bash`, or at minimum state the limitation in security.md and claude-workflow.md, which currently describe these files as "blocked".
3. **minor**: The `.env` read check (`guard-bash.mjs:39-45`) is easy to get around. `cat<.env` passes because `<` is not in the allowed prefix set. `grep . .env`, `sed -n p .env.local`, `awk`, `Select-String`, `node -e "...readFileSync('.env')"` and `cp .env x && cat x` all pass. Treat it as a guard against accidents only, and say so in the docs. Adding `grep|sed|awk|Select-String` and `<` would close the cheap cases.
4. **minor**: `protect-files` compares paths case-sensitively, but Windows is case-insensitive. `Evidence/Skill-V1/a.md` and `.claude/Settings.Local.json` get through. A path into a sibling worktree (`../career-center-wt/x/evidence/skill-v1/...`) resolves to `../...` and is not checked at all. Fix: lowercase `rel` before matching, and match against the path segments after any worktree root.
5. No secrets, real personal data or resume content are in the diff. The fixtures and examples use fictional names.

**Verdict: request changes.** Fix L1 (the contract allows AI-proposed `confirmed-gap`) and R1 (the hooks can edit their own config). Fix R2, or document it as a limitation. The rest are minor or nits and can be done later. This review is AI-generated in a separate context; the other partner still needs to do a human review.

## Resolution (REVISE)

The revisions are commits on `p3/7-partner-b-handoff`, the top of the stack.
`p3/1` itself is not rewritten, so the PR 1 diff still shows the reviewed
state. PR 4 contains the fixes.

| # | Resolution |
| --- | --- |
| C1 | **Needs the user's decision.** It changes a hook's protection list. See R1. |
| C2 | **Fixed.** `claude-workflow.md` now lists all six extensions. |
| L1 | **Accepted, with the reason recorded.** In T6 the only `confirmed-gap` proposal comes from the user choosing "I don't have this skill" (deterministic, no LLM), and it still needs a separate accept step. The `contracts.ts` comment now says that an AI or LLM must never set it. If T6 later adds an LLM step, it must not produce `confirmed-gap`. Changing the type itself is shared-contract work for the T6 PR, which both partners review. |
| L2 | **Deferred to T6.** The T6 spec already marks the interview API as a contract refinement (an `id` field for answers). |
| L3–L6 | **Documented, not fixed.** `guard-bash` is an accident guard, not a security boundary. The limits are now listed in `claude-workflow.md`. Hardening is a follow-up. |
| E1–E3 | **Deferred.** Follow-up: more hook test cases, a `GUARD_BRANCH` override, a `test:hooks` script. The script is for B's CI (#16). |
| A2 | **Accepted** as is. |
| A3 | **Deferred** (lint-hook warning on ESLint crash or timeout). |
| R1 | **Needs the user's decision.** Making the hooks protect `.claude/settings.json` and `.claude/hooks/**` changes Claude Code's own guard configuration. The writing session does not make that change on a reviewer's suggestion. Recommended: yes. |
| R2 | **Documented.** `security.md` and `claude-workflow.md` now say the file protection covers Claude's edit tools only, and that shell commands can still write protected paths. |
| R3, R4 | **Documented** as known limits (the `.env` read guard is accident-level; paths are matched case-sensitively; sibling worktree paths are not covered). |
