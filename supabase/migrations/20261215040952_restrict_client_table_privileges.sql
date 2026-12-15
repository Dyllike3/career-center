-- Applied to the live project as 20261215040952 (restrict_client_table_privileges).
-- Keep the application DML grants from 0020, 0021 and 0030, including
-- UPDATE on action_items.status only. Table-wide operations do not need
-- to be available to the client role. TRUNCATE is outside row policies.
revoke truncate, references, trigger
  on table public.recommendations, public.action_plans, public.action_items, public.applications
  from authenticated;
