# Final-delivery gates — `p3/21-final-delivery` @ `adf036f` (2026-12-14 PT, local Windows)

Every gate was run on the merged tip: origin/main `9475c2f` + PR #33 branch + review/QA/doc commits + `p3/21a-home-modules` + `p3/21b-quota-route-tests`. The outputs are the raw files in this folder.

| Gate | File | Result |
| --- | --- | --- |
| `npm ci` (lockfile only; no new deps) | 00 | exit 0 |
| Format, changed files | 01 / **01b** | `format-check-changed.mjs` exits 1 **silently on Windows** (`execFileSync("npx")` without a shell; `npx` is `npx.cmd`). Direct `npx prettier --check` on the same 4 changed code files: "All matched files use Prettier code style!", exit 0 |
| Lint | 02 | exit 0 |
| Typecheck | 03 | exit 0 |
| Unit/integration + coverage | 04 / **04b** | 04: 751 passed, **4 failed** of 755. All 4 are `scripts/cli.test.mjs` `EPERM … symlink` (Windows account cannot create symlinks; pre-existing, recorded in earlier evidence). 04b with only that file excluded: **62 files, 746 tests passed; 94.95 % lines, 92.92 % statements, 87.11 % branches, 94.56 % functions** |
| E2E (Playwright, memory + fake LLM) | 05 / **05b** | Full suite: **29 passed, 1 failed** (`e2e/job-gap-analysis.spec.ts:11`, Partner B). The same spec run alone: 1 passed. The home-modules writer saw the same failure with `src/app/page.tsx` reverted to base, so it predates this branch. It looks like a local parallel-ordering issue; main CI passed 30/30. Not fixed here (B-owned). |
| Build | 06 | exit 0 |
| Secret scan (tracked files) | 07 | `secret-scan: 725 file(s) clean`, exit 0 |
| `npm audit --omit=dev` | 08 | `found 0 vulnerabilities` |

**Not run here:** GitHub Actions CI, CodeQL and Gitleaks. They run only after the user pushes. The remote results are what count for the submission.
