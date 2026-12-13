# Production setup: Supabase + Vercel (issue #5)

For Partner A (the account owner). Free tiers only. Credentials are typed into
each service's web UI. **Never paste keys into chat, issues, commits, logs, or
screenshots.** Save verification output (with keys and emails of real people
removed) under `evidence/p3/deploy/`.

Status on 2026-12-12: **not done**. The code paths below are covered only by
mocked unit tests.

## 0. Before you start

- The `p3/*` branches must be on GitHub (Vercel deploys from GitHub).
- Until PRs merge into `main`, verify on a **preview deployment** of
  `p3/7-partner-b-handoff`, which contains auth, the database code, and Resume
  Import. Production (`main`) gets the same settings once merged.

## 1. Supabase

1. Create a project at supabase.com (free plan). Pick a region near you.
   Store the database password in your password manager. The app does not
   need it.
2. **Apply the migration:** *SQL Editor* → *New query* → paste the whole of
   `supabase/migrations/0001_profile.sql` → *Run*. It should finish with no
   errors and create `skills`, `evidence`, `experiences`, `projects`, the RLS
   policies, and `replace_profile`.
3. **Check isolation in the database:** run `supabase/tests/rls_isolation.sql`
   in a new query. It creates two fictional users, checks that each sees only
   their own rows, then rolls everything back. It must end with no
   `FAIL:` exception. Copy the result into `evidence/p3/deploy/01-rls.txt`.
4. **Auth settings:**
   - *Authentication → Sign In / Providers → Email*: keep enabled.
   - **Turn "Confirm email" off for now.** The app has no email-confirmation
     callback route yet (known gap, see §5). With confirmation on, new users
     get a link the app cannot complete.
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

Record the steps and results (no passwords or keys) in
`evidence/p3/deploy/02-production-check.md`, with screenshots if useful. Then
update `docs/p3-checklist.md` (A1.4, A1.5) and `docs/architecture.md`
(remove "unverified" where verified).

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
| Email-confirmation callback route (`/auth/confirm`) | A | Needed to turn Supabase "Confirm email" back on. |
| **Resume prompt-injection limitation: security review needed** | A + B (security sub-agent, #17) | If a resume contains planted text and the model "quotes" that planted sentence, the quote really is verbatim in the user's own document, so it can still be proposed as Demonstrated. Today's controls: output validation, no `confirmed-gap` from AI, a minimum quote length that must mention the skill, and the user must tick each item. Review before enabling the real provider. Options: flag quotes that sit next to instruction-like text, show the quote's location in the resume, or require the user to confirm demonstrated items separately. |
| Rate limiting for AI routes | A | See §4.3. |
| CI deploy gates | B (#16) | Preview/production deploys run only after checks pass. |
| Last-write-wins profile saves | A | Decision D4. Acceptable for a single user and device; revisit if needed. |
