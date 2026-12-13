## Summary
Closes #3 (local issue #3, AI Resume Import with human review). TDD, built in the `resume-import` worktree.

Paste text or load a `.txt`/`.md` file. The AI proposes skills, the server validates the output, and the user reviews, edits, and selects. Only the selected skills are saved.

**The real Anthropic provider is not enabled.** Using `@anthropic-ai/sdk` needs approval for the dependency and for paid use. Until then the provider fails closed (`503 ai_unavailable`), and dev/test/E2E use a deterministic fake.

## Acceptance criteria (docs/issue-plan.md #3)
- [x] 1 paste or load .txt/.md · [x] 2 proposals shown, nothing saved · [x] 3 non-verbatim quotes downgraded (≥ 15 chars, mentions the skill, case-sensitive) · [x] 4 AI confirmed-gap rejected and listed · [x] 5 existing skills marked, never overwritten · [x] 6 untick/rename/change status, only ticked items saved · [x] 7 demonstrated needs evidence · [x] 8 prompt-injection fixture (route level) · [x] 9 AI failure keeps text, saves nothing (502/503) · [x] 10 > 50 000 chars → 413 (and a client-side message)

## Test evidence
- RED `1fb251f` (39 failed / 149 passed): `evidence/p3/tdd/issue-3-resume-import/01-red.txt`
- GREEN `b8416ae` (206 tests, 9 E2E): `02-green.txt`
- REFACTOR `687335c` (209 tests, 87.0 % lines): `03-refactor.txt`
- Review fixes `c465d7a` (222 tests, 87.2 % lines, 9 E2E, typecheck clean, lint 0 errors): `04-after-review-fixes.txt`
- Playwright MCP browser check with screenshots: `evidence/p3/mcp-checks/issue-3-resume-import.md`

## Security checklist (docs/security.md)
- [x] SA1 · [x] SA2 accept route writes only to the session user (spoofed `userId` test) · [x] SA3 text ≤ 50 000 chars, acceptance validator · [x] SA4 output validated; confirmed-gap never proposed; demonstrated needs a verbatim quote; explicit selection · [x] SA5 resume wrapped as data, closing tag neutralized, injection fixture · [x] SA6 no keys (provider not enabled) · [x] SA7 raw model output never returned; server logs carry only validator messages · [x] SA8 no new dependencies

Known limit: if a model copies an injected sentence from the resume as its "quote", it is verbatim text in the user's own document and may be proposed as demonstrated. The user still has to review and tick it.

## AI disclosure
- **Estimated AI contribution:** __ % (author to fill in)
- **Tools used:** Claude Code (Claude Opus 5.5), sub-agents: 1 independent reviewer, MCP: Playwright MCP (browser check), worktree: `../career-center-wt/resume-import`
- **Human review performed by the author:** __

## Independent AI review
Verbatim review and resolution table: `evidence/p3/reviews/issue-3-ai-review.md` (no blockers; 2 major and 5 minor findings fixed; nits 8–9 fixed, 10 accepted, 11 deferred).

## Human review (other partner)
<!-- Partner B -->
