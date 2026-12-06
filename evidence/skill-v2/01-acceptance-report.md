## Result: T2 — Basic Career Gap Analysis

T2 is in place: a Gap Analysis page at `/gap-analysis`, linked from the home page. It reads the T1 Career Profile and puts every requirement in exactly one category. All 10 acceptance criteria are met. Nothing is committed yet.

### Acceptance criteria
| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | Gap Analysis page reachable from home | Met | Unit test "links to the Gap Analysis page"; e2e clicks the home link; MCP walkthrough clicked it (`evidence/mcp/screenshots/01-home.png`) |
| 2 | Enter role name and add/remove requirements; blank and duplicate flagged | Met | Unit tests "rejects blank requirement", "rejects duplicates case-insensitively after trimming", "removes a requirement by id"; page tests "flags blank and duplicate requirements", "persists the role name and removes requirements"; MCP walkthrough showed `"Docker" is already a requirement.` for " docker " |
| 3 | Reads the T1 Career Profile (same stored data) | Met | Page uses `useProfile` (same key `career-center:profile:v1`, same `parseProfile`); page test seeds that key; e2e and MCP walkthrough build the profile on `/profile` |
| 4 | Each requirement in exactly one of four categories per the rules | Met | Unit tests "profile status of … maps to …", "puts each requirement in exactly one category and counts them" |
| 5 | Missing skill → Unknown / needs clarification, never Confirmed gap (dedicated test) | Met | Unit test "classifies a required skill missing from the profile as unknown, never confirmed-gap"; e2e asserts Docker is in Unknown and absent from Confirmed gap; MCP walkthrough: deleting Kubernetes from the profile moved it from Confirmed gap to Unknown (`05-removed-skill-becomes-unknown.png`) |
| 6 | "Needs clarification" list with a prompt per item | Met | Unit test "includes unknown items and self-reported items without evidence only"; page test checks the Docker and React prompts |
| 7 | Summary counts per category | Met | Page test checks the Summary list (1/1/1/1); MCP walkthrough showed 1/1/1/2 |
| 8 | Empty profile → all Unknown, with an explanation | Met | Unit test "treats every requirement as unknown with an empty profile"; page test "explains an empty profile…" |
| 9 | Role and requirements persist across refresh | Met | e2e reloads and re-checks everything; page test "loads a stored role…"; MCP walkthrough reloaded (`04-gap-analysis-after-reload.png`) |
| 10 | Unit tests for classification incl. missing-skill rule; e2e profile → requirements → results | Met | `src/lib/gapAnalysis.test.ts` (23 tests); `e2e/gap-analysis.spec.ts` |

### Assumptions
- A1 — Blank and duplicate requirements are rejected with a visible message (the spec allows "ignored or flagged").
- A2 — One target role. Its name is optional; results appear once there is at least one requirement.
- A3 — The role is stored under a new key `career-center:target-role:v1` as `{ name, requirements: [{ id, name }] }`; corrupt data falls back to an empty role. T1's stored data is unchanged.
- A4 — A profile skill marked `demonstrated` with no evidence is classified Self-reported. T1 already prevents this state, so this only guards against hand-edited data.
- A5 — Three prompt variants: not in the profile, in the profile as `unknown`, and self-reported without evidence.
- A6 — A self-reported skill that has evidence stays in Self-reported but is not listed under "Needs clarification", following the spec's definition literally.

### Changes
- `src/lib/gapAnalysis.ts` — new pure module: requirement editing, classification, clarification prompts, counts, tolerant parse/serialize.
- `src/lib/gapAnalysis.test.ts` — new unit tests.
- `src/app/useStoredString.ts` — new shared hook for a `localStorage` string (no reads during server render, works across tabs, tolerates blocked storage), extracted from T1's hook.
- `src/app/profile/useProfile.ts` — now built on `useStoredString`; its behavior and API are unchanged (T1's tests pass).
- `src/app/gap-analysis/page.tsx`, `page.module.css`, `page.test.tsx` — the new page, its styles and component tests.
- `src/app/page.tsx`, `page.module.css`, `page.test.tsx` — the Gap Analysis card now links to `/gap-analysis`; the "Planned" label and its unused CSS were removed.
- `e2e/gap-analysis.spec.ts` — new e2e test: profile → requirements → results → refresh.

### Plan vs actual
| Planned | Actual | Why |
|---|---|---|
| Home page: add a link only | Also removed the "Planned" fallback and the `.status` CSS | With both cards linked, that branch could never render; leaving dead code was against the skill's rules |
| Gap page with its own CSS module | Its own module, plus the profile page's CSS module for layout, form, notice and status-badge styles | Reuses the existing badge colors instead of copying ~60 lines |
| Everything else (8 files) | As planned | — |

### Validation (final pass on the final tree)
- typecheck: pass
- lint: pass
- unit tests: 74 passed / 0 failed (5 files)
- e2e tests: 4 passed / 0 failed
- build: pass (`/gap-analysis` prerendered as static content)
- browser check: done with Playwright MCP. Screenshots `evidence/mcp/screenshots/01-home.png` … `05-removed-skill-becomes-unknown.png`; console showed 0 errors and 0 warnings

### Issues found during validation
- None. Every command passed the first time it was run; there was no fix-and-rerun cycle.

### Limitations and known issues
- Matching is exact after trimming and lowercasing: "JS" does not match "JavaScript", and "Type Script" does not match "TypeScript" (both are tested). Fuzzy and synonym matching are non-goals.
- The role name is saved on every keystroke. A blank role name is allowed.
- There is one target role; choosing between several roles is not supported.
- Each requirement shows the skill name as you typed it (e.g. "react"), not the profile's spelling; the match detail shows the profile status.
- Prompts are fixed English templates.

### Out-of-scope observations
- On every page, the snapshot shows an `alert` node that is Next.js's route announcer, not app content. A test that calls `getByRole("alert")` without scoping it to the page content could match it in a real browser. The jsdom unit tests are not affected.
- The CLI `claude mcp list` still shows `playwright` as "⏸ Pending approval", although the desktop session uses its tools.

### Suggested next steps
- Commit T2 and its evidence.
- Then finish the Phase 5 deliverables (checklist, iteration log, MCP docs, retrospective, README).
