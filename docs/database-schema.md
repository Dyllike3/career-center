# Database Schema

Supabase Postgres. Migrations live in `supabase/migrations/` and are applied
with the Supabase SQL editor or `supabase db push` (CLI not installed on the
Partner A machine yet; see the handoff doc).

Status: **Partner A tables are written as migration SQL but have not yet been
applied to a real Supabase project** (no credentials available on
2026-12-12). Treat RLS behavior as unverified until
`supabase/tests/rls_isolation.sql` has been run against a real project.

## Conventions

- Every user-owned table has `user_id uuid not null default auth.uid()
  references auth.users (id) on delete cascade`, a btree index on `user_id`,
  RLS enabled, and four policies (`select`, `insert`, `update`, `delete`) for
  role `authenticated`, each using `(select auth.uid()) = user_id`.
- `anon` gets no grants. `authenticated` gets only `select, insert, update,
  delete` on user tables.
- Primary keys are `uuid` (`gen_random_uuid()` default; the client may supply
  one so optimistic UI ids stay stable).
- `created_at timestamptz not null default now()`; mutable tables also have
  `updated_at`.
- Security-definer functions are avoided. The one RPC (`replace_profile`) is
  `security invoker`, so RLS still applies inside it, and sets
  `search_path = ''`.

## Migration ownership

| File prefix | Owner | Contents |
| --- | --- | --- |
| `0001_profile` | A | `skills`, `evidence`, `experiences`, `projects` (used by T7 since 2026-12-13), `replace_profile()` |
| `0002_interview` | A | `interview_answers` (T6) |
| `0010_jobs` | B | `target_jobs` (written, unapplied) |
| `0011_job_requirements` | B | `job_requirements` (written, unapplied) |
| `0020_planning` … | B | `recommendations`, `action_plans`, `action_items` |
| `0030_applications` … | B | `applications` |

Process: one migration per PR; never edit a migration that has been applied to
the shared Supabase project — add a new one. Changing a table you do not own
needs the owner's review. Numbers are reserved per owner to avoid collisions
when working in parallel worktrees.

## Partner A tables (`0001_profile`) [written, unapplied]

```mermaid
erDiagram
  auth_users ||--o{ skills : owns
  auth_users ||--o{ experiences : owns
  auth_users ||--o{ projects : owns
  skills ||--o{ evidence : "supported by"
  skills {
    uuid id PK
    uuid user_id FK
    text name "1-100 chars, unique per user (lower)"
    text status "demonstrated|self-reported|confirmed-gap|unknown"
    int position
    timestamptz created_at
    timestamptz updated_at
  }
  evidence {
    uuid id PK
    uuid user_id FK
    uuid skill_id FK "on delete cascade"
    text text "1-1000 chars"
    text url "nullable, http(s)"
    int position
    timestamptz created_at
  }
  experiences {
    uuid id PK
    uuid user_id FK
    text title
    text organization
    date start_date
    date end_date
    text description
  }
  projects {
    uuid id PK
    uuid user_id FK
    text name
    text description
    text url
    text_array skill_names
  }
```

Database-level guarantees (in addition to app validation):

- `skills.status` check constraint limits values to the four statuses.
- Unique index on `(user_id, lower(name))`.
- `evidence.user_id` must equal its skill's `user_id` (composite foreign key
  `(skill_id, user_id) → skills(id, user_id)`), so a user cannot attach
  evidence to another user's skill even through a crafted insert.
- The "demonstrated needs evidence" rule is enforced in the app and in
  `replace_profile()` (it raises if violated), not with a trigger.

`replace_profile(p_profile jsonb)` deletes the caller's skills (evidence
cascades) and inserts the supplied ones in one transaction. It always uses
`auth.uid()`; there is no user id parameter.

## Partner A (`0002_interview`) [written, unapplied]

`supabase/migrations/0002_interview.sql`; isolation check
`supabase/tests/rls_isolation_interview.sql` (to run in #5).

| Column | Type | Notes |
| --- | --- | --- |
| `id` | uuid PK | |
| `user_id` | uuid | standard owner column + RLS (four policies) |
| `question_id` | text | `skill:<skillId>`, ≤ 100 chars |
| `skill_id` | uuid | **no FK**: `replace_profile()` re-inserts skills on every save; the app re-checks the skill on accept |
| `skill_name` | text | 1–100 chars |
| `question` | text | ≤ 500 chars |
| `choice` | text | `used`/`little`/`none` |
| `answer` | text | ≤ 1000 chars (evidence limit) |
| `proposed_status` | text null | never `demonstrated`; `confirmed-gap` only when `choice = 'none'` (check) |
| `proposed_evidence` | text null | only for `choice = 'used'`, 1–1000 chars |
| `decision` | text | `pending`/`accepted`/`rejected` |
| `created_at`, `decided_at` | timestamptz | `decided_at` set exactly when decided (check) |

Partial index on `(user_id, created_at) where decision = 'pending'`, and a
partial **unique** index on `(user_id, skill_id) where decision = 'pending'`
(at most one pending answer per skill; the app maps `23505` to `409`).

## Partner B, proposed [Partner B to confirm]

| Table | Key columns |
| --- | --- |
| `target_jobs` | **Written in `0010_jobs.sql`, not applied to a real project, RLS script `supabase/tests/rls_jobs.sql` never run.** `id, user_id, title (1–150), company (≤150), url (http(s), ≤2000), description (≤20 000), created_at, updated_at`; `unique (id, user_id)`; index `(user_id, created_at desc)`; trigger `target_jobs_limit` caps 100 rows per user. |
| `job_requirements` | **Written in `0011_job_requirements.sql`, not applied to a real project, RLS script `supabase/tests/rls_job_requirements.sql` never run.** `id, user_id, target_job_id, name (1–100), importance ('required'/'preferred'), source_quote (≤300), created_at`; composite FK `(target_job_id, user_id) → target_jobs (id, user_id)` on delete cascade; unique `(target_job_id, lower(btrim(name)))`; trigger `job_requirements_limit` caps 50 rows per job. |
| `recommendations` | `id, user_id, kind, title, rationale, skill_names text[], project_id → projects null, estimated_hours` |
| `action_plans` | `id, user_id, target_job_id null, hours_per_week, weeks, created_at` |
| `action_items` | `id, user_id, plan_id → action_plans, recommendation_id null, title, estimated_hours, due_date, status` |
| `applications` | `id, user_id, target_job_id null, company, role, stage, applied_on, notes, updated_at` |

All follow the conventions above (owner column, RLS, four policies). Gap
analysis results are computed on demand and not stored (architecture D7).

## Demo AI quota (PR #32, `20261215051440_ai_demo_quota.sql`)

| Object | Notes |
| --- | --- |
| `career_center_private.ai_demo_quota` | Single row (`singleton boolean primary key default true check (singleton)`), `calls` (global count) and `per_user` jsonb counter keyed by `auth.uid()`. RLS enabled with **no policies**, and all table privileges revoked from `public`, `anon` and `authenticated`: deny-by-default for clients. |
| `career_center_private.reserve_ai_call()` | `security definer`, `search_path = ''`. Atomically increments the counters only while `calls < 30` and the caller's count `< 8`; returns `false` when the limit is reached or there is no `auth.uid()`. Execute is granted to `authenticated` only. |
| `public.reserve_ai_call()` | Wrapper the server calls over the session-bound client before every OpenAI request. Execute is granted to `authenticated` only (not `anon`). |

No refund on failed provider calls. The `authenticated` role has `usage` on schema `career_center_private`, so keep that schema out of the PostgREST exposed schemas (review finding S18). Fixture: `supabase/tests/ai_demo_quota.sql` (checks the `authenticated` table privileges; `anon` table privileges are not checked, finding S19).
