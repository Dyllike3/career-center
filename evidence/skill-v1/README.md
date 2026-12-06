# Evidence: Skill V1 on T1 — Career Profile

| File | What | Captured |
| --- | --- | --- |
| `01-session-transcript.md` | Rendered transcript of the real session: the user's `/implement-feature T1` invocation, the skill text Claude Code injected (V1), every tool call and its (truncated) result, the clarification question, the final report, and the follow-up commit request | 2026-12-05, from the Claude Code session JSONL (`7a9ac82d-….jsonl`) with `scripts/render-transcript.mjs`; email and home path redacted, hidden reasoning omitted, visible progress notes kept |
| `02-acceptance-report.md` | The V1 final report, verbatim | Extracted from the same JSONL (assistant message 2026-12-06T06:55:48Z UTC) |
| `03-validation-output.txt` | Full output of `typecheck`, `lint`, `test`, `test:e2e`, `build` re-run at commit `68a0316` | 2026-12-05, during the Phase 2 closeout (the original in-session runs appear, tail-only, in the transcript) |

## Session facts

| Fact | Value |
| --- | --- |
| Date | 2026-12-05 local (UTC−8) = 2026-12-06 06:50:25Z → 06:55:48Z UTC, about 5.5 minutes to the final report |
| Tool | Claude Code 2.1.332, Claude desktop app (Code tab) |
| Model | Claude Opus 5.5 (`claude-opus-5-5`) |
| Invocation | User typed `/implement-feature T1`; the injected text begins `# /implement-feature — V1` (transcript, first two entries) |
| Questions asked | 1, via `AskUserQuestion`: what a `demonstrated` skill falls back to when its last evidence is removed. Answer: `self-reported` |
| Commit | `68a0316`, made only after the user asked in a separate message |

## Correction: evidence URL wording (verified 2026-12-05)

The V1 report's *Limitations* says: "an evidence link must be filled in but
isn't checked for a valid format." The first half is **wrong**; it was a
documentation error in the report, not a product defect.

What was checked:

- `src/lib/profile.ts` `addEvidence`: `url` is optional and trimmed, and a
  blank URL is dropped (`url ? { id, text, url } : { id, text }`).
- `src/app/profile/SkillItem.tsx`: the field is labelled "Link (optional)", the
  form uses `noValidate`, and only the description is checked.
- Unit test `evidence > adds evidence with optional URL, trimming input` adds
  evidence with a whitespace-only URL and expects no `url` key. It passes
  (`03-validation-output.txt`).
- e2e `add a skill from the home page, refresh…` adds evidence **without** a
  link and passes.

What the sentence should have said: *the link is optional; when one is given,
its format is not validated.* That half is accurate: a value like `not a url`
is stored and shown as a relative link. React 19 already blocks `javascript:`
URLs (checked with `renderToString`; it writes a blocking placeholder).
AC3 asks only for an "optional URL", so this is a known limitation rather
than an acceptance-criteria violation. No code was changed.

**Other acceptance criteria re-checked:** AC1–AC11 were each traced back to
the code and passing tests during the closeout. No violations were found, so
no corrective code changes were needed.

## Observations (inputs to V2)

Every item below is something that actually happened in the transcript.

| # | Observation | Where in transcript | Good/Bad |
| --- | --- | --- | --- |
| O1 | Phase 1 found the spec gap (fallback status after the last evidence is removed) and asked before coding | `AskUserQuestion` at 06:50:59Z | Good: keep |
| O2 | Several other open decisions (Demonstrated disabled until evidence exists, no automatic promotion, duplicates blocked rather than flagged) were decided without asking and only stated in one line. V1's rule ("wait for approval on any open design decision") was applied to only one of them | Progress note at 06:51:52Z (the only place these choices are recorded) | Mixed: V1's rule was too blunt to follow literally |
| O3 | The Phase 3 file table listed 7 rows. The final change added 3 files not in the table (`SkillItem.tsx`, `StatusSelect.tsx`, `useProfile.ts`) and replaced the planned "reads storage in an effect" with `useSyncExternalStore`. The report mentioned the storage change but never reconciled plan against actual | Phase 3 table vs `Write` calls 06:53–06:54Z | Bad: plan drift not reported |
| O4 | Unit test failed: `getByRole("button", { name: /Remove Docker/ })` found nothing because the visually hidden `<span> {name}</span>` lost its leading space, giving the name "RemoveDocker". Fixed with `aria-label` | Tool result 06:54:34Z | Bad: an accessible-name pitfall |
| O5 | e2e failed: `getByLabel("Status")` hit a strict-mode violation because Playwright matches label text as a substring and also found the "Statuses" region. Fixed with `{ exact: true }` | Tool results 06:54:57Z / 06:55:04Z | Bad: an ambiguous locator |
| O6 | After the last edit (to the e2e spec), only e2e, build and lint were re-run; the unit tests were not re-run on the final tree | 06:55:13Z, 06:55:25Z | Minor gap |
| O7 | The report contained a false statement (the URL "must be filled in") that contradicted AC3 and the code. The Phase 8 review checked each AC but did not check the *Limitations* text against the code | Final report | Bad: report accuracy |
| O8 | The workflow ended at the report. Nothing was saved to `evidence/`, although CLAUDE.md requires real evidence for the assignment. This closeout had to rebuild it afterwards | End of session | Bad: missing step |
| O9 | The report admitted what was not done ("didn't check the page with Playwright MCP"). The UI was never looked at in a real browser by the agent, even though the Playwright MCP server was configured | Final report | Honest, but a gap |
| O10 | The hard constraints held: no commit until asked, no new dependencies, no unrelated changes | Whole session; `git status` before commit | Good: keep |
| O11 | `AGENTS.md` carries a binding rule (read the bundled Next.js docs before writing code). V1 only says "read CLAUDE.md and what it points to", and CLAUDE.md doesn't point to AGENTS.md. It was read only because it showed up in `git ls-files` | 06:50:34Z | Fragile: worked by luck |
