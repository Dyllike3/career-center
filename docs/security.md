> **Security correction (2026-12-14):** CodeQL analysis completed successfully, but the separate [CodeQL security check 151541399257](https://github.com/Dyllike3/career-center/runs/151541399257) failed with a high-severity `js/incomplete-sanitization` finding in `e2e/helpers.ts`. PR #24 is **not security-green**. The finding must be fixed and the separate security check rerun successfully; workflow success alone is insufficient. Historical success snapshots below describe workflow execution, not absence of security alerts.

# Security

Career Center stores sensitive career information (skills, history, resume
text). This document lists the threats we design for, the controls, and the
security acceptance criteria every PR must meet.

## Security acceptance criteria (part of the Definition of Done)

- [ ] **SA1 Identity from session only.** Handlers get the user from
  `getCurrentUser()`; no user id is read from body, query, or headers.
- [ ] **SA2 Isolation tested.** New data access has a test proving user B
  cannot read or change user A's data (service/route level), and new tables
  have RLS with `(select auth.uid()) = user_id` policies.
- [ ] **SA3 Input validated.** Request bodies pass a pure validator with
  length limits before use.
- [ ] **SA4 AI output validated and confirmed.** LLM output is parsed and
  validated; nothing AI-generated is saved without explicit user selection.
  AI never proposes `confirmed-gap`; `demonstrated` requires a verbatim quote.
- [ ] **SA5 Untrusted documents.** Resumes/JDs are wrapped as data in
  prompts; tests include a prompt-injection fixture.
- [ ] **SA6 No secrets.** No keys in code, tests, logs, fixtures, or
  screenshots; server-only keys never use the `NEXT_PUBLIC_` prefix.
- [ ] **SA7 Safe errors.** Error messages are generic; internals go to server
  logs only.
- [ ] **SA8 Dependencies.** New packages approved and `npm audit` reviewed.

## OWASP Top 10 (2021) mapping

| Risk | Where it applies | Control |
| --- | --- | --- |
| A01 Broken Access Control | Every user-owned table/endpoint | Server-side user resolution (SA1), RLS on every table, composite FK evidence→skill owner, isolation tests (SA2), 404 rather than 403 for others' ids. |
| A02 Cryptographic Failures | Session cookies, keys | Supabase-managed JWT sessions over HTTPS (Vercel); `getClaims()` verifies signatures; keys only in env vars. |
| A03 Injection | DB, LLM prompts | Supabase client parameterizes queries; RPC uses `search_path = ''`; prompt injection: documents delimited as data, output schema-validated, no tool execution from model output. |
| A04 Insecure Design | AI features | Proposal → human confirmation design; AI cannot set `confirmed-gap`. |
| A05 Security Misconfiguration | Backends | Memory backend and fake LLM refuse to run in production; RLS enabled + `anon` revoked; no wildcard CORS. |
| A06 Vulnerable Components | npm deps | `npm audit` in CI (Partner B), dependency approval rule. |
| A07 Identification & Auth Failures | Login | Supabase Auth (password policy, rate limits); never trust `getSession()` on the server. |
| A08 Software & Data Integrity | CI/CD, AI output | Validated AI JSON; protected `main` + required reviews (to configure). |
| A09 Logging & Monitoring Failures | Server errors | Log unexpected errors server-side without resume text or secrets. |
| A10 SSRF | URLs in evidence/jobs | We store URLs but never fetch them server-side. Any future fetcher needs an allowlist. |

## Security gates (rubric S4)

| Gate | Owner | Status |
| --- | --- | --- |
| Pre-commit secrets detection | A (local hook) / B (CI) | Claude Code PreToolUse hook blocks writes to `.env*` and staged-secret patterns in `git commit` (built); a git pre-commit scanner (`.githooks/pre-commit`, verified locally) and gitleaks in CI (passed on PR #22/#24) are Partner B's (`ci-cd.md`). **Limit:** Claude Code hooks are accident guards. Shell commands can bypass the file protection, and the hooks do not protect their own config (see `claude-workflow.md`). |
| `npm audit` | B | local audit clean; remote audit passed on PR #22/#24 |
| SAST or security sub-agent | B | CodeQL analysis workflow succeeded, but separate security check failed high-severity `js/incomplete-sanitization`; remediation and remote clearance required. Independent reviewer/security evidence exists on local task #17 |
| Security acceptance criteria in DoD | A | built (this file + `conventions.md`) |
| OWASP awareness in CLAUDE.md | A | built (`CLAUDE.md` imports this file) |

## Secrets handling

- `.env*` is gitignored; `.env.example` lists names only.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are
  public by design (RLS protects data). `ANTHROPIC_API_KEY` is server-only.
- Vercel and GitHub secrets are entered by a human in each service's UI;
  Claude never prints or writes secret values.

## Open security review items (before production release)

| Item | Status |
| --- | --- |
| Resume prompt-injection limitation: a planted sentence that the model quotes is verbatim in the user's own document and can pass the Demonstrated quote check. Nothing is saved automatically. Since the final REVISE pass (2026-12-15, local commits on `p3/21-final-delivery`, not yet deployed) resume proposals start **unselected**, as Job Center suggestions do, so the user must tick a planted claim deliberately before Add saves it. Before that change they were pre-selected and one click saved them (final-delivery review S1). | **Open; no risk decision recorded.** The real OpenAI provider was enabled in production by PR #32 without a recorded review of this item (independent review of PR #32, finding S1, `evidence/p3/reviews/pr-32-summary.md`). Current mitigations: proposals only, verbatim-quote check, **opt-in selection** (each proposal ticked by the user, then Add), lifetime quota. Opt-in reduces one-click acceptance; it is **not** a complete fix: a user can still tick a plausible planted claim, and the quote check cannot tell a planted sentence from a real one. Partner A made the opt-in change; Partner B should confirm it, and the residual risk decision is still for both partners (`evidence/p3/reviews/pr-final-delivery-resolutions.md`). Accepting the risk for the fictional-data demo or adding a mitigation is a decision for both partners. Details and options: `production-setup.md` §5. |
| No rate limit on AI routes | **Partially addressed** (PR #32): a lifetime quota of 30 attempts across all accounts and 8 per account is reserved atomically in Postgres before any provider call (`20261215051440_ai_demo_quota.sql`); exhaustion returns `429`. It bounds cost but is not a time-window rate limit, and four accounts (or direct RPC calls) can exhaust the shared pool, an availability risk. Regression tests for the 429 path: `evidence/p3/tdd/final-quota-429-tests/`. |
| Supabase RLS and auth not yet run against a real project | Open. Verification steps: `production-setup.md` §1–3. |

## Local CodeQL remediation, remote clearance pending

Both unsafe regex expressions in the E2E sign-in helper were replaced with exact full-URL verification. Six regression tests and full validation pass locally (653 tests, 22 E2E, 94.47% lines). The separate remote CodeQL security check must pass after publication; analysis workflow success is insufficient. [Exact alert, TDD and evidence](../evidence/p3/security-codeql/README.md).
