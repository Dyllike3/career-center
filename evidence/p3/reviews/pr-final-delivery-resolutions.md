# REVISE: resolutions for the final-delivery review

These are resolutions for the findings in [pr-final-delivery-summary.md](pr-final-delivery-summary.md), from the review of `origin/main...p3/21-final-delivery` at `93ef496`.

- **Who made the changes:** the writing session (Claude Code), on 2026-12-15, after the user asked for the REVISE step.
- **What they are not:** AI revisions. They are not a human review.

| ID | Severity | Resolution | What changed / why |
| --- | --- | --- | --- |
| S1 | medium | **Fixed (docs); code changed later the same day.** Update 2026-12-15: the owner (Partner A) authorized opt-in selection, implemented test-first (`evidence/p3/tdd/final-resume-opt-in/`, reviewed in `final-revise-*.md`). **Partner B should confirm it**; the residual prompt-injection risk decision is still for both partners. The original resolution follows. | `docs/security.md:66` now says new resume proposals are **pre-selected** (`selected: !s.alreadyInProfile`), so one click on Add saves a planted claim unless the user unticks it. The listed mitigation now reads "an explicit Add click on a pre-selected list (opt-out, not opt-in)", and the row names opt-in selection as an option. The same correction was made in `docs/openai-demo-provider.md:28` (7 of 9 were unticked; nothing was saved until Add) and in the older `docs/security-review.md:85` ("The user still has to tick it"). The UI was **not** changed. Switching to opt-in, at least for `demonstrated`, changes tested behaviour (`src/app/resume-import/page.test.tsx:78`). It belongs with the open prompt-injection risk decision, which both partners must make. If they choose it, it should be a separate test-first change. |
| S2 | low | **Fixed** | The local Windows account name in paths was replaced with `<user>` in the 5 cited evidence files and in the new `pr-final-delivery-security-reviewer.md`. Afterwards, `grep -i` for the name in changed or untracked files finds nothing. The three verbatim review files carry a redaction note at the end. **Not changed:** the two pre-existing occurrences on `origin/main`, in `evidence/p3/memory/01-memory-snapshot-kickoff.txt` and `evidence/p3/reviews/issue-3-ai-review.md`. They are outside this diff, and editing older evidence is left to the owner. |
| S3 | low | **Fixed** for `docs/production-setup.md`; **accepted** for `docs/final-execution-handoff.md` | `production-setup.md`: line 3 now carries the same "Update (same day, later)" sentence as the other banners. Line 7 now says the two-account matrix and review confirmations remain, and the single-account matrix and real AI were observed. Line 13 now records the observed extraction. Each change links `evidence/p3/final-qa/`. The handoff file is the dated execution spec from PR #33 and is kept as written. |
| S4 | low | **Fixed** | `production-setup.md:7` now says "the owner reports a passing quota fixture check (not observed by Claude)", matching `README.md:27`. |
| S5 | low | **Fixed** | `demo-recording-script.md:38`: the closing narration now says real authenticated extraction was observed on December 14 with fictional data, within the lifetime quota. |
| S6 | low | **Fixed (PR text). The test is deferred to Partner B.** | `docs/prs/pr-final-delivery.md:22` now reads "quota 429 path tested for the provider and the resume route (jobs route: Partner B follow-up)". The jobs-route test belongs to Partner B's feature. |
| S7 | low | **Accepted** | `NAV_ORDER` is a hand copy of `NAV_LINKS`. Importing `AppHeader` would pull in the async server component's module graph. A shared plain module would be a small refactor outside this fix. The comment in the test points at the source. |
| S8 | low | **Accepted** | The gates ran at `adf036f`; the later commits change only docs and evidence. Remote CI at the pushed head is authoritative. |
| S9 | info | **Deferred** | `format-check-changed.mjs` fails silently on Windows. This is pre-existing, outside the diff, and already recorded in `evidence/p3/final-delivery/README.md`. |
| S10 | info | **Accepted** | The REFACTOR step is formatting only, as disclosed in the TDD README. The file name `03-validation.txt` is kept because the file holds the validation run. |
| S11 | info | **Deferred** | The pre-existing "PR #24 not security-green" banners in `architecture.md` and `security.md` are outside this diff. They need a separate docs pass. |
| S12 | info | **Accepted** | The deployment id, plan tier and sign-in expiry window are not secrets and grant no access. |
| S13 | info | **Deferred** | Retake the signed-out home thumbnail after the 9-module home page deploys. This is already listed in `docs/showcase-submission-template.md`. |
| S14 | info | **Accepted** | Markdown is outside the project's format gate. The repo's Markdown is not Prettier-formatted overall. |

## Still required

- Partner B's human C.L.E.A.R. review.
- Both partners' decision on the prompt-injection risk, including whether resume proposals should be opt-in.
