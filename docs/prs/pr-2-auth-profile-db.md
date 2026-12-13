## Summary
Closes #2 (local issue #2, Auth, user isolation, server-persisted Career Profile). TDD.

Sign up / sign in / sign out, route guard (`src/proxy.ts`), server-side user resolution, per-user profile persistence (memory backend for dev/test, Supabase + RLS for production), app shell with nav.

**New dependencies (need approval, record it here):** `@supabase/ssr`, `@supabase/supabase-js`, `@vitest/coverage-v8`.

## Acceptance criteria
See `docs/issue-plan.md` #2. All are met with the memory backend. The Supabase path is covered by mocked unit tests only (**unverified** against a real project, see #5).

## Test evidence
- RED `69bb0ef` (64 failed / 71 passed): `evidence/p3/tdd/issue-2-auth-profile/01-red.txt`
- GREEN `1b88bdb` (144 tests, 8 E2E): `02-green.txt`
- REFACTOR `ce43ad7` (149 tests, 79.8 % lines): `03-refactor.txt`
- Review fixes `9366b00` (167 tests, 84.7 % lines, 8 E2E, typecheck and lint clean): `04-after-review-fixes.txt`

## Security checklist (docs/security.md)
- [x] SA1 user only from `getCurrentUser()` · [x] SA2 isolation tests (service, route, E2E) + RLS migration (unverified) · [x] SA3 validators with limits · [ ] SA4 n/a · [ ] SA5 n/a · [x] SA6 no secrets, `.env.example` lists names only · [x] SA7 generic errors · [ ] SA8 `npm audit` for the new packages: to run before merge

## AI disclosure
- **Estimated AI contribution:** __ % (author to fill in)
- **Tools used:** Claude Code (Claude Opus 5.5), sub-agents: 1 independent reviewer (general-purpose), MCP: none, skills: none invoked
- **Human review performed by the author:** __

## Independent AI review
Verbatim review and resolution table: `evidence/p3/reviews/issue-2-ai-review.md` (12 of 13 findings fixed or partly fixed; 10, 11, 13 deferred with reasons).

## Human review (other partner)
<!-- Partner B -->
