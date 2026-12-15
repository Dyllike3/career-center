# Integrated database verification — December 14, 2026 (Pacific)

## Scope

Partner A directed ChatGPT through the authenticated Supabase and GitHub integrations. The database migration files were taken from the integrated candidate containing both partners' features (QA head `30ebc4c`, integration baseline `7caa918`). The later Partner B commit `842a5ec` changes only test helpers/tests and documentation, not the existing migrations. Both histories are preserved in `97083d2`.

## Applied migrations (verified from live migration history)

| Version (UTC) | Name |
| --- | --- |
| 20261214083211 | 0001_profile |
| 20261214083213 | 0002_interview |
| 20261215040633 | 0010_jobs |
| 20261215040646 | 0011_job_requirements |
| 20261215040653 | 0020_recommendations |
| 20261215040658 | 0021_plans |
| 20261215040703 | 0030_applications |
| 20261215040952 | restrict_client_table_privileges |

The five new feature migrations and the privilege hardening migration returned success. The last migration revokes only TRUNCATE, REFERENCES and TRIGGER from authenticated on four tables; ordinary app grants and RLS are preserved. Its SQL is now versioned in `supabase/migrations/20261215040952_restrict_client_table_privileges.sql`.

## Observed verification results

All eight existing RLS scripts (profile, interview, experiences/projects, jobs, job requirements, recommendations, plans, applications) completed in a transaction, with savepoint rollback between fixture groups. They completed again after the privilege correction. These are SQL-level role/ownership checks, not browser logins or concurrent load tests.

The final readback returned:

| Check | Result |
| --- | --- |
| Public application tables | 11 |
| Tables with RLS enabled and four policies | 11 |
| Tables with extra authenticated TRUNCATE/TRIGGER/REFERENCES grants | 0 |
| Tables with anonymous table access | 0 |
| Authenticated SELECT/INSERT/DELETE grants on all 11 tables | true |
| Authenticated action_items.status UPDATE | true |
| Authenticated action_items.title UPDATE | false |
| Anonymous create_action_plan RPC EXECUTE | false |
| Authenticated create_action_plan RPC EXECUTE | true |
| Remaining fixture accounts | 0 |

Existing two interview answers from the earlier QA account were left unchanged. No real account data was deleted. Supabase security advisor reports one remaining warning: [leaked password protection disabled](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection). The new read-only privilege regression encodes the above observed checks; it is not claimed to have been run until separately verified.

## Remaining release checks

- Fresh CI and separate CodeQL security check on the combined candidate; human cross-review is still pending.
- Integrated preview with the correct Supabase environment; two-user browser flows and API adapter verification.
- Production Site URL and email delivery; real AI extraction remains disabled, with explicit unavailable responses.
- Public production deployment from main after release review. No production release is claimed in this record.
