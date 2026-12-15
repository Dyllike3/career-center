# TDD evidence: home page lists all nine modules

Branch `p3/21a-home-modules` (base `9475c2f`). Partner A app-shell fix.

- Start: `2026-12-14T21:52:27-08:00` (`date -Iseconds`)
- End: `2026-12-14T21:56:21-08:00` (`date -Iseconds`, taken before this README was committed)

## Problem

Production QA on 2026-12-14 found that the signed-out home page
(`src/app/page.tsx`) listed only 5 modules (Career Profile, Experience &
Projects, Resume Import, Career Interview, Gap Analysis), while the main
navigation (`NAV_LINKS` in `src/app/AppHeader.tsx`) has 9. Job Center,
Portfolio, Planner and Applications were missing. Those four pages are
Partner B's; this change only links to them and does not modify them.

## Change

- `src/app/page.test.tsx`: each of the four modules is a level-2 heading link
  with the right href; the `Modules` list has 9 items whose hrefs follow the
  main navigation order (`/profile`, `/experience`, `/resume-import`, `/jobs`,
  `/interview`, `/gap-analysis`, `/portfolio`, `/planner`, `/applications`).
- `src/app/page.tsx`: four entries added to `modules` in that order. Summaries
  are taken from each page's own intro text (`src/app/jobs/page.tsx`,
  `src/app/portfolio/Portfolio.tsx`, `src/app/planner/Planner.tsx`,
  `src/app/applications/Applications.tsx`); the Portfolio summary keeps the
  page's "unknown means not enough information, not a gap" wording.
  Existing names ("Career Profile", "Career Interview", …) are unchanged.

## Commits

| Step | Hash | Subject |
| --- | --- | --- |
| RED | `668d700` | `test(home): RED — home page lists all nine modules` |
| GREEN | `2bd40ac` | `feat(home): GREEN — link Job Center, Portfolio, Planner and Applications from home` |
| REFACTOR | `2b13b66` | `refactor(home): apply Prettier formatting to home page test` (formatting only, needed by the changed-files Prettier check) |

## Commands and results

| Command | Result | File |
| --- | --- | --- |
| `npm ci` | `found 0 vulnerabilities`; no package added or upgraded | — |
| `npx vitest run src/app/page.test.tsx` (RED) | `Tests  5 failed \| 4 passed (9)`; failures: "Unable to find an accessible element with the role "heading" and name "Job Center"" (and Portfolio, Planner, Applications), and "expected [...] to have a length of 9 but got 5" | `01-red.txt` |
| `npx vitest run src/app/page.test.tsx` (GREEN) | `Tests  9 passed (9)` | `02-green.txt` |
| `npm run typecheck` | exit 0 | `03-validation.txt` |
| `npm run lint` | exit 0 | `03-validation.txt` |
| `npm test` | `Test Files  1 failed \| 62 passed (63)`, `Tests  4 failed \| 750 passed (754)` | `03-validation.txt` |
| `npm run test:e2e` (run 1 and run 2) | `1 failed`, `29 passed` each time | `03-validation.txt` |
| `npm run test:e2e` with base `page.tsx` (control) | `1 failed`, `29 passed`, same test | `03-validation.txt` |
| `npx playwright test e2e/job-gap-analysis.spec.ts` | `1 passed (7.8s)` | `03-validation.txt` |

### Failures (not caused by this change)

1. **`npm test`: 4 failures in `scripts/cli.test.mjs`** (`format-check-changed.mjs`
   suite): `Error: EPERM: operation not permitted, symlink ...`. The test
   creates a symlink, which this Windows account is not allowed to do. This
   branch does not touch `scripts/`, and the same Windows `EPERM` is already
   recorded on the base in `evidence/p3/deploy/qa/README.md`.
2. **`npm run test:e2e`: `e2e/job-gap-analysis.spec.ts:11`** fails in the full
   suite (twice) at `region("Demonstrated").getByText("TypeScript")`; the
   page snapshot shows `Unknown: 3`. The spec never opens `/`. It passes when
   run alone, and the full suite fails the same way with `src/app/page.tsx`
   temporarily restored to base `9475c2f`, so it is independent of this
   change. Not fixed here (out of scope; it is in a Partner B spec). Noted as
   an out-of-scope finding.

## E2E locator check

No E2E spec uses an unscoped `getByRole("link"|"heading")` with the names Job
Center, Portfolio, Planner or Applications on the home page. Specs that open
`/` use "Career Interview", "Career Profile" (`exact: true`), "Gap Analysis"
scoped to the `Modules` list, and the banner's "Sign in", all still unique.
On the home page the nav says "Portfolio"/"Planner"/… as well, but no locator
targets those names there.
