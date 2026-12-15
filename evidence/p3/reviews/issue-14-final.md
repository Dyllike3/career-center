## Context

Read-only final follow-up reviewed the corrected scheduler, migration 0021 and expanded SQL tests. No tests executed independently; the root reports 459 passing tests.

## Logic

The two prior blocking regressions are corrected: scheduling consistently uses hours, and advisory locking removes the parent UPDATE privilege requirement. Horizon validation and missing/null RPC validation remain corrected.

One deployment-hardening finding remains: **explicitly revoke authenticated table-level UPDATE before granting `UPDATE(status)`**. A narrower GRANT does not remove existing privileges. Supabase default privileges can grant authenticated users table-level UPDATE when these tables are created. Add:

```sql
revoke update on public.action_plans, public.action_items from authenticated;
grant update(status) on public.action_items to authenticated;
```

Otherwise immutable-field protection depends on environment-specific defaults.

## Evidence

Expanded SQL tests now check successful owner status updates, denied title mutations, missing/null RPC items and atomic rollback after invalid items. These cover the previous review gaps and should detect the remaining privilege concern when executed.

## Architecture

Domain/service/repository boundaries remain clear. Owner-scoped reads, composite ownership references and status-only API mutations remain intact. Server-generated API IDs and timestamps are preserved.

## Risk

No further concrete application defects found in this follow-up. Live SQL execution, database concurrency behavior and human review remain unverified. Recommend explicit privilege revocation before approval; retain the stated live-service limitations.
