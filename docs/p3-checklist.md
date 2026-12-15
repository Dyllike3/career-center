> **Security correction (2026-12-14):** CodeQL analysis completed successfully, but the separate [CodeQL security check 151541399257](https://github.com/Dyllike3/career-center/runs/151541399257) failed with a high-severity `js/incomplete-sanitization` finding in `e2e/helpers.ts`. PR #24 is **not security-green**. The finding must be fixed and the separate security check rerun successfully; workflow success alone is insufficient. Historical success snapshots below describe workflow execution, not absence of security alerts.

# P3 checklist — final submission audit, 2026-12-14 Pacific

All **200 rubric points** are covered below; this is a readiness audit, not a predicted grade. [Stable rubric](p3-rubric.md) is a transcription; verify the original Canvas handout. ✅ evidenced · 🟡 partial · ⬜ outstanding. Historical test/failure evidence remains intact.

Current candidate: [draft PR #24](https://github.com/Dyllike3/career-center/pull/24), `p3/ab-integration` at `7caa91851f64ceeda48b951a4345bd965f2cbec9`, base `p3/8-release-readiness`. [Remote and human-review snapshot](../evidence/p3/submission-readiness/README.md). Local validation: 647 tests, 22 parallel E2E, 94.47% lines. PR #22 attempt 2 and PR #24 CI/CodeQL succeeded; AI review skipped. No live deployment is claimed.

## Application quality — 40 points

| Item | Status | Evidence / remaining requirement |
| --- | --- | --- |
| A1.1 Real problem | 🟡 | Complete integrated career workflow; production AI is unavailable, release scope decision remains. |
| A1.2 Roles or feature areas | 🟡 | Profile/import/interview/history/jobs/gap/portfolio/planner/tracker exist. Q1 Excellent-band interpretation remains open; no invented admin role. |
| A1.3 Portfolio quality | 🟡 | Tested UI/APIs and domain rules; personal visual/accessibility/performance sign-off pending. |
| A1.4 Public production deployment | ⬜ | No verified public production URL. Follow production setup. |
| A1.5 Next full stack + DB/auth + hosting | 🟡 | Next 16, Supabase adapters, seven migrations/eight RLS scripts written; live auth/SQL/RLS/Vercel unverified. |

## Claude Code mastery — 55 points

| Item | Status | Evidence / remaining requirement |
| --- | --- | --- |
| C2.1 Modular CLAUDE | ✅ | Five imported guidance modules, commit `9c7b0cf`. |
| C2.2 Auto-memory actual use | ✅ | `evidence/p3/memory/02-recall-2026-12-13.md` and original snapshots. |
| C2.3 CLAUDE evolution | ✅ | Git history retains homework and P3 versions. |
| C2.4 Architecture/conventions/testing | ✅ | Imported guidance and Mermaid architecture. |
| C2.5 Two custom skills | ✅ definitions | `/implement-feature` and `/review-pr` V3. Definition is not invocation. |
| C2.6 Both partners use skills | ✅ recorded runs | A T6 and B local task #11 original Claude transcripts in `evidence/p3/skills/`. Codex is not counted. Fresh `/review-pr` invocation still separate/open. |
| C2.7 Iteration from real use | 🟡 | `/implement-feature` V1–V3 real-use evidence; second-skill simulations/iterations exist, fresh actual invocation and Excellent-band target need honest verification. |
| C2.8 At least two hooks | ✅ | protect-files, guard-bash, lint-changed. |
| C2.9 Pre/PostToolUse | ✅ | Settings and genuine hook firing evidence. |
| C2.10 Quality-enforcement hook | ✅ | ESLint PostToolUse and negative checks. |
| C2.11 MCP server | ✅ | `.mcp.json`, genuine Playwright MCP transcripts/screenshots. |
| C2.12 Custom agent actual use | 🟡 | Definitions/reviewer simulations exist; fresh Claude registration and real invocation not established. Codex separate contexts do not prove this. |
| C2.13 Parallel features in worktrees | 🟡 | Worktrees/histories recorded; sequential feature work does not prove simultaneous development. Clarify course interpretation or supply genuine external evidence. |
| C2.14 Independent writer/reviewer PRs | ✅ | Published PRs #16–#24 link separate AI reviews and resolution records; human review assessed separately. |
| C2.15 C.L.E.A.R. PR comments | 🟡 | B's comments on A PRs #1–#7 verified, followed by manual approvals; A's comments/reviews of B pending. |
| C2.16 AI disclosure | 🟡 | Tools/takeover and pending review accurately disclosed; each author must confirm their own estimated percentages. |

## Testing and TDD — 30 points

| Item | Status | Evidence / remaining requirement |
| --- | --- | --- |
| T3.1 Three genuine cycles | ✅ | Auth, resume and multiple B features retain RED/GREEN/REFACTOR; see evidence indexes. A T7 third commit is tests-only; A T8 has no refactor. |
| T3.2 RED committed first | ✅ | `69bb0ef`, `1fb251f`, `3e0977d` and original logs. |
| T3.3 Unit/integration | ✅ | 647 local tests, service/route/component/script behavior; remote test job succeeded. |
| T3.4 Playwright | ✅ | 22 local E2E; integrated remote E2E job succeeded. |
| T3.5 Coverage ≥70% | ✅ | 94.47% local lines, 70% gate on all metrics; remote coverage job succeeded. |
| T3.6 Meaningful edge cases | ✅ | Isolation, injection, stale proposals, capacity, atomicity adapters, failed saves and cross-feature paths; live database verification remains separate. |

## CI/CD and production — 35 points

| Requirement | Status | Evidence / remaining requirement |
| --- | --- | --- |
| ESLint/Prettier | ✅ | PR #22/#24 quality jobs succeeded. |
| Typecheck | ✅ | Same quality jobs. |
| Unit/integration | ✅ | Both CI runs succeeded. |
| E2E | ✅ | Both CI runs succeeded. |
| Dependency/security scanning | ✅ | Dependency Review, audit, full-history Gitleaks and CodeQL succeeded; earlier failure preserved. |
| AI PR review execution | ⬜ | Workflow skipped, not passed; requires approved provider/budget or professor-approved alternative. No paid activation authorized. |
| Vercel preview | ⬜ | Use published `p3/ab-integration`; no deployment evidence. |
| Production on main | ⬜ | No authorized merge performed or verified production deployment. |
| S4.1 Pre-commit secret detection | ✅ | Hook self-tests and repository scan; remote Gitleaks also passed. |
| S4.2 npm audit | ✅ | Local zero findings and remote audit success. |
| S4.3 SAST/security review | 🟡 | Analysis workflow succeeded but separate CodeQL security check failed high severity. Exact-URL fix passes local regression/full validation; remote clearance pending. [Remediation](../evidence/p3/security-codeql/README.md). |
| S4.4 Security DoD | ✅ | SA1–SA8 in security/conventions and PR criteria. |
| S4.5 OWASP awareness | ✅ | Imported security module maps Top 10. |

## Pair process — 25 points

| Item | Status | Evidence / remaining requirement |
| --- | --- | --- |
| P5.1 Two sprint plans/retrospectives | 🟡 | Templates and factual evidence summary exist; actual participant dates/decisions and both sprint retrospectives need confirmation. |
| P5.2 Issues with ACs | ✅ B | GitHub Issues #8–#15 and draft PR links; verify any A-specific Issue requirement separately. |
| P5.3 Branch per issue | ✅ | Preserved A/B issue branches and stack mapping. |
| P5.4 Authentic PR reviews | 🟡 | B manually approved A #1–#7 at current heads; A review of B #16–#24 pending. |
| P5.5 Standups | ⬜ | Three per sprint per partner = 12 authentic updates; templates are not evidence. Supply genuine external links if available; do not backdate. |
| P5.6 C.L.E.A.R./disclosure | 🟡 | B comments complete; reciprocal comments and author percentage confirmation pending. |
| P5.7 Meaningful contributions | 🟡 | Both implementation histories exist; contribution balance and personal attribution need human assessment, not fabricated percentages. |

## Documentation/demo — 15 points

| Item | Status | Evidence / remaining requirement |
| --- | --- | --- |
| D6.1 README | 🟡 | Current integrated status and setup links; add verified production URL after deployment. |
| D6.2 Mermaid architecture | ✅ | `docs/architecture.md`. |
| D6.3 Paired published blog | 🟡 | `technical-blog-draft.md` prepared; both authors must edit/confirm and publish. |
| D6.4 5–10 minute video | 🟡 | Detailed A/B outline; no recording or final URL verified. |
| D6.5 Separate 500-word reflections | ⬜ | Each partner writes their own; factual retrospective is not a personal reflection. |
| D6.6 Showcase | 🟡 | Template prepared; deployed URL, thumbnail, video, blog and final submission receipt missing. |

## Human gates and prioritized blockers

1. A reviews B PRs #16–#24; confirm author AI disclosures, protected-branch settings and review freshness before any separately authorized merge.
2. Run all seven migrations/eight isolation scripts in a disposable Supabase project, deploy integration preview, verify two-user persistence/auth/RLS, then separately authorize and verify production. No service-role key in app.
3. Resolve real-provider and skipped AI-review rubric scope with explicit dependency/cost approval or professor-accepted limitation. Current stub 503 is not working production extraction.
4. Complete genuine sprint/process evidence, fresh Claude invocation/agent evidence where required, paired blog/video and personal reflections/showcase.
5. H1: real Slack project approval link/date, at least a week before deadline, remains unverified. H2: exact Canvas deadline/timezone remains unconfirmed (working date Dec 15 evening Pacific is not a verified deadline). H3: roles vs feature areas Q1 remains open; C.L.E.A.R. Q2 was resolved.

No numerical score is awarded. The separate CodeQL security check remains a release blocker at `7caa918`; documentation changes after that SHA need their own review/checks. Historical local-only counts and failed attempts remain in evidence and the dated delivery reports, not current status.
