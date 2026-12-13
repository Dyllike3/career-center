# Production setup: Supabase + Vercel (issue #5)

For Partner A (the account owner). Free tiers only. Credentials are typed into
each service's web UI. **Never paste keys into chat, issues, commits, logs, or
screenshots.** Save verification output (with keys and emails of real people
removed) under `evidence/p3/deploy/`.

Status on 2026-12-13: **not done** (no credentials on the development
machine). The code paths below are covered only by mocked unit tests. The
**exact manual actions** are collected in §6.

## 0. Before you start

- The `p3/*` branches must be on GitHub (Vercel deploys from GitHub).
- Until PRs merge into `main`, verify on a **preview deployment** of
  `p3/8-release-readiness`. That branch is the top of the Partner A stack: it has
  auth with the email-confirmation route, the database code, Resume Import,
  the Interview, and Experience & Projects. Production (`main`) gets the same
  settings once merged.

## 1. Supabase

1. Create a project at supabase.com (free plan). Pick a region near you.
   Store the database password in your password manager. The app does not
   need it.
2. **Apply the migrations, in order:** *SQL Editor* → *New query* → paste
   the whole file → *Run*, once per file:
   1. `supabase/migrations/0001_profile.sql` creates `skills`, `evidence`,
      `experiences`, `projects`, their RLS policies, and `replace_profile`.
   2. `supabase/migrations/0002_interview.sql` creates `interview_answers`
      with RLS and the one-pending-answer-per-skill index.

   Each must finish with no errors.
3. **Check isolation in the database:** run each script in a new query:
   - `supabase/tests/rls_isolation.sql` covers skills and evidence.
   - `supabase/tests/rls_isolation_interview.sql` covers interview answers.
   - `supabase/tests/rls_isolation_history.sql` covers experiences and projects.

   Each script creates two fictional users, checks that each sees only their
   own rows and that the CHECK constraints hold, then rolls everything back.
   Each must end with its "…checks passed" row and no `FAIL:` exception. Copy
   the results into `evidence/p3/deploy/01-rls.txt`.
4. **Auth settings:**
   - *Authentication → Sign In / Providers → Email*: keep enabled.
   - **"Confirm email" can stay on.** The app now has the callback route
     `/auth/confirm` (T8). Make the confirmation email link to it:
     *Authentication → Emails → Confirm signup* template. Replace the link
     with:

     ```
     {{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/profile
     ```

     This is the token-hash flow from Supabase's server-side auth guide for
     Next.js. Check the current menu names in the dashboard. A link that is
     invalid or expired lands on `/login` with a fixed notice. If you
     prefer to skip email confirmation for the demo, turn it off instead. Both
     work.

     **The link always uses the Site URL.** The app sends no
     `emailRedirectTo`, so the Redirect URLs list does not apply to this
     template. While you verify on a **preview** deployment, set the Site URL
     to that preview's URL. Once production is deployed, set it back to the
     production URL. Otherwise the confirmation link opens a deployment that
     may not have `/auth/confirm` yet (T8 review R1).
   - *Authentication → URL Configuration*: set **Site URL** to the Vercel URL
     once you have it, and add the preview URL pattern under Redirect URLs.
5. **Copy two public values** from *Project Settings → API Keys / Data API*:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

   **Do not** use the secret or service-role key anywhere in this app.

## 2. Vercel

1. vercel.com → *Add New → Project* → import `Dyllike3/career-center`.
   Framework preset: Next.js. Keep the default build settings.
2. *Settings → Environment Variables*, for **Production and Preview**:

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL from step 1.5 |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key from step 1.5 |
   | `LLM_PROVIDER` | `anthropic` (see §4: AI stays switched off and shows a clear "unavailable" message) |

   **Do not set** `CAREER_CENTER_BACKEND=memory`,
   `CAREER_CENTER_ALLOW_TEST_BACKENDS`, or `ANTHROPIC_API_KEY`. The memory
   backend and fake AI are refused on Vercel in code anyway.
3. Deploy. For a branch preview, push the branch and open its preview URL from
   the Vercel dashboard. Put the URL into Supabase's Site URL / Redirect URLs
   (step 1.4).

## 3. Verify production auth and isolation

On the deployed URL, in two different browsers (or one normal and one private
window), using fictional emails you control:

1. `/profile` while signed out → redirected to `/login`.
2. Browser A: sign up as user A → add skill "Rust" → reload → "Rust" is still there.
3. Browser B: sign up as user B → `/profile` is empty, and "Rust" is not visible.
4. B adds "Go"; A reloads and still sees only "Rust".
5. Sign out in A → `/profile` redirects to `/login` → sign in again → "Rust" is back.
6. Supabase *Table Editor → skills*: two rows with different `user_id`s.
7. `/resume-import` → Extract → expect "The AI service is unavailable right
   now. Nothing was saved" (AI deferred). This proves production does **not**
   fall back to fake AI.
8. With "Confirm email" on, and the Site URL pointing at the deployment you
   are checking (§1.4): sign up as a new fictional user → open the email
   → the link lands on `/profile` signed in. Open the same link again → `/login`
   shows "That confirmation link is invalid or has expired…".
9. `/interview` as user A: answer "I've used it" for "Rust" with an example →
   reload → the proposal is still pending → Accept → `/profile` shows the
   evidence. User B sees no pending proposals.
10. `/experience` as user A: add an experience and a project linked to "Rust"
    → reload → both are there. "Rust" keeps its status. User B's
    `/experience` is empty.
11. Supabase *Table Editor*: `interview_answers`, `experiences` and `projects`
    rows carry user A's `user_id` only.

Record the steps and results (no passwords or keys) in
`evidence/p3/deploy/02-production-check.md`, with screenshots if useful. Then
update `docs/p3-checklist.md` (A1.4, A1.5) and `docs/architecture.md`
(remove "unverified" where verified). Claude Code can write these files from
your notes, but it must not invent results.

## 4. AI provider: deferred (not installed, no paid calls)

**Current behavior (verified by tests):**
- The fake provider is refused whenever `VERCEL`/`VERCEL_ENV` is set or
  `NODE_ENV=production` (unless the local-only test flag is set). Production
  can never silently use fake AI.
- With `LLM_PROVIDER=anthropic`, the stub returns `503 ai_unavailable` with
  a clear message.
- With nothing set, the default selects the fake, which is refused. The route
  returns a generic `500`, logged server-side. That's still safe, but less
  clear, which is why §2 sets `LLM_PROVIDER=anthropic`.

**What a real integration needs** (each item needs approval where noted):

1. **Approvals:** the new dependency `@anthropic-ai/sdk` (run `npm audit`,
   record in the PR) and paid API usage with a key and a spending limit set
   in the Anthropic Console.
2. **Code** (`src/server/llm/anthropic.ts`, Partner A):
   - Implement `completeJson` with the official SDK's Messages API: model
     from `ANTHROPIC_MODEL` (default `claude-opus-5-5`), the prompt's
     `system`/`user`, and structured JSON output constrained by
     `EXTRACTION_SCHEMA`. Check the exact SDK parameters against the SDK
     docs at implementation time.
   - Parse the JSON and keep the existing `validateExtraction` gate
     unchanged.
   - Map SDK errors (rate limit, overload, timeout, network, auth) to
     `LlmUnavailableError`.
   - Treat a refusal or truncation (`max_tokens`) as invalid output.
   - Set a request timeout. Never log resume text or the key.
3. **Abuse and cost control (must come before enabling):**
   - per-user rate limit on `POST /api/resume-import/extract`;
   - keep the 50,000-character cap;
   - consider a daily per-user quota.
4. **Hosting:** check the Vercel plan's function duration limit against
   typical model latency, and set the route's `maxDuration` if needed.
5. **Tests:** unit tests with a mocked SDK client (no network). The fake
   stays for tests and E2E. One manual smoke test with a fictional resume,
   only after the cost approval.
6. **Config:** `ANTHROPIC_API_KEY` set only in Vercel (server-side, never
   `NEXT_PUBLIC_`).

## 5. Known gaps to close before a real release

| Gap | Owner | Notes |
| --- | --- | --- |
| ~~Email-confirmation callback route (`/auth/confirm`)~~ | A | **Done in T8** (`p3/8-release-readiness`). It still needs the email template change in §1.4 and a check against a real project (§3.8). |
| **Resume prompt-injection limitation: security review needed** | A + B (security sub-agent, #17) | If a resume contains planted text and the model "quotes" that planted sentence, the quote really is verbatim in the user's own document, so it can still be proposed as Demonstrated. Today's controls: output validation, no `confirmed-gap` from AI, a minimum quote length that must mention the skill, and the user must tick each item. Review before enabling the real provider. Options: flag quotes that sit next to instruction-like text, show the quote's location in the resume, or require the user to confirm demonstrated items separately. |
| Rate limiting for AI routes | A | See §4.3. |
| CI deploy gates | B (#16) | Preview/production deploys run only after checks pass. |
| Last-write-wins profile saves | A | Decision D4. Acceptable for a single user and device; revisit if needed. |
| Soft 100-item cap on experiences/projects | A | Checked before insert, not in the database (T7 review L2). Acceptable for one user's browser. |

## 6. Manual actions for the user (in order)

Claude Code cannot do these. There are no credentials or CLIs on the
development machine, and pushes and merges need your approval.

1. **Push the branches** yourself. The guard hook blocks pushes from Claude.
   The exact commands are in the final hand-off report and in
   `docs/release-checklist.md`.
2. **Open the stacked PRs** from `docs/prs/` (base = the branch below).
   Before opening each one, fill in the "% AI-generated" estimate and
   what you reviewed.
3. **Supabase** (§1):
   1. Create the project.
   2. Run `0001`, then `0002`.
   3. Run the three RLS scripts.
   4. Set the email template, or turn "Confirm email" off.
   5. Set the Site URL and Redirect URLs.
4. **Vercel** (§2):
   1. Import the repository.
   2. Set the three environment variables for Production and Preview.
   3. Deploy a preview of `p3/8-release-readiness`.
5. **Verify** (§3, steps 1–11) with fictional accounts, and save the notes
   under `evidence/p3/deploy/`.
6. **Decide** whether to approve the `@anthropic-ai/sdk` dependency and paid
   API use (§4). Until you do, AI stays off in production.
7. **Partner B:** human reviews of PRs 1–8 (C.L.E.A.R. comments), and the
   reserved features and gates (#10–#17).
