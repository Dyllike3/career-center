# T8 — Release readiness (local issue #8)

**Status:** Done (local) 2026-12-13. Validation, review and evidence are in `evidence/p3/tdd/T8/` and `evidence/p3/reviews/T8-ai-review.md`. Built by Claude Code in Partner A's session,
under the user's approval for autonomous completion. Not a skill run.
Branch `p3/8-release-readiness` (worktree `../career-center-wt/release-readiness`),
stacked on `p3/6-experiences-projects`. Partner A.

## Goal

Close the Partner A production gaps that need no credentials, so that issue #5
(Vercel + Supabase) can be done in one sitting once the user creates the
projects.

## Scope

1. **`/auth/confirm` email-confirmation callback** (TDD). This is the gap listed in
   `production-setup.md` §5. Without it, Supabase "Confirm email" has to stay off.
   - `GET /auth/confirm?token_hash=…&type=email|signup&next=/path`.
   - The parameters are validated by a pure parser: token hash 1–512 chars `[A-Za-z0-9_-]`,
     type `email` or `signup` only, and `next` passed through `safeNextPath`.
   - Supabase backend: `auth.verifyOtp({ type, token_hash })`.
     - Success → 303 to `next`, on the same site, with the session cookies set.
     - Any failure (invalid parameters, Supabase error, or exception) → 303 to `/login?error=confirm`.
       Nothing from the query or from Supabase is echoed back.
   - Memory backend: 303 to `/login` (there is nothing to confirm).
   - `Cache-Control: private, no-store` on every response.
   - The login page shows a fixed notice for `error=confirm` only.
   - Out of scope: password recovery, invites, magic links and email change. Their
     types are rejected until those flows exist.
2. **Production setup docs:**
   - migration `0002`
   - the RLS scripts for interview / history
   - the Supabase email template change
   - verification steps for the new features
   - the exact list of manual actions
3. **Housekeeping found during audits:** ESLint ignores `coverage/`.
4. **Rubric/evidence docs:**
   - auto-memory recall evidence
   - P3 checklist update
   - security review
   - demo outline
   - Partner B integration notes

## Acceptance criteria

1. Valid link → `verifyOtp` called with exactly `{ type, token_hash }` → redirect to a safe `next`.
2. Invalid or expired link, or malformed parameters → `/login?error=confirm`. Malformed parameters never reach Supabase.
3. Off-site `next` values → `/profile`.
4. Memory backend never calls Supabase.
5. The login notice is fixed text, and the `error` value is never rendered.
6. `/auth/confirm` is public (the proxy does not redirect it).
7. Unit, route and component tests; full validation passes.
