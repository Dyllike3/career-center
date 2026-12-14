> **Security correction (2026-12-14):** CodeQL analysis completed successfully, but the separate [CodeQL security check 151541399257](https://github.com/Dyllike3/career-center/runs/151541399257) failed with a high-severity `js/incomplete-sanitization` finding in `e2e/helpers.ts`. PR #24 is **not security-green**. The finding must be fixed and the separate security check rerun successfully; workflow success alone is insufficient. Historical success snapshots below describe workflow execution, not absence of security alerts.

# Current release checklist — 2026-12-14 Pacific

- [x] Publish eight B feature branches and integration `p3/ab-integration` at `7caa918`.
- [x] Create B Issues #8–#15, draft feature PRs #16–#23 and integration draft #24.
- [x] Verify CI/Dependency Review/audit/Gitleaks/coverage/E2E/build and CodeQL on #22/#24; AI review skipped.
- [x] B manually comments and approves A PRs #1–#7 against current heads.
- [ ] A genuinely reviews B PRs #16–#24; authors confirm AI percentages.
- [ ] Owner verifies protections/check contexts and preserves TDD/merge history. No settings change is authorized here.
- [ ] Execute [complete Supabase/Vercel runbook](production-setup.md) using integration preview; capture live evidence.
- [ ] Resolve AI scope, skipped review rubric item, Q1 and exact course deadline.
- [ ] Complete [all 200-point audit requirements](p3-checklist.md), paired blog/video, personal reflections and showcase.
- [ ] Separately authorize merges; re-evaluate stacked bases and check the final main candidate; never force push or squash TDD history.
- [ ] Verify actual main production deployment, smoke, two-user persistence/isolation, public URL and submission receipt.

[Exact remote/review evidence](../evidence/p3/submission-readiness/README.md). A's review order for the feature graph is documented in integration/publication records; this checklist is not authorization to merge or modify branches/settings. Prior branch publication commands and failed validation logs remain in Git history/evidence, not repeated as pending work.
