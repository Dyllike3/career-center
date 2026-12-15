# Issue #3 — Independent AI review

- **Reviewer:** a separate general-purpose sub-agent (fresh context). It was
  given only the diff (`git diff 9366b00..687335c`, evidence excluded), the
  acceptance criteria, the security criteria, and read-only access to the
  worktree. It did not see the writing session's reasoning.
- **Date:** 2026-12-12
- **Reviewed commit:** `687335c` (branch `p3/3-resume-import`)
- This is an AI review. It does **not** replace Partner B's human review.

## Review (verbatim)

Independent review of branch p3/3-resume-import, diff at C:/Users/xiaow/AppData/Local/Temp/claude/s/293641614517/scratchpad/issue3.diff. I read the diff plus src/lib/profile.ts, src/lib/profileInput.ts, src/server/http.ts and src/server/services/profileService.ts in E:/career-center-wt/resume-import. I modified no files and ran no tests, so everything below comes from reading the code.

**Blockers:** none found.

**Findings**

1. **Major: AC1 is not implemented** (src/app/resume-import/page.tsx:556-562). The page has a textarea only. There is no way to load a .txt or .md file, and no test for it. A user with a resume file has to open it and paste the text by hand. Fix: add `<input type="file" accept=".txt,.md,text/plain,text/markdown">`, read it with `file.text()` on the client, refuse files over 50 000 characters, put the text in the textarea, and add a component test.

2. **Major: a trivial quote is enough to propose "demonstrated"** (src/lib/resumeImport.ts:1113-1116). The check is just `resume.includes(normalizeSpace(rawQuote))`, with no minimum length and no link to the skill. So `{name:"Kubernetes", suggestedStatus:"demonstrated", evidenceQuote:"Example"}` stays demonstrated, and the page shows "Example" as evidence, already filled in. This meets the letter of "verbatim quote" but not the intent of the domain rule. Also, the match ignores case, and the code returns the model's text (`rawQuote`) rather than the resume's own wording, so "BUILT A TYPESCRIPT DASHBOARD" counts as verbatim. Fix: require a minimum length (for example 3 or more words or 15 or more characters), consider requiring that the quote mentions the skill name, and return the matching slice of the resume instead of the model's string. Add tests for each.

3. **Minor: going over the 200-skill limit returns a generic 500** (src/server/services/resumeImportService.ts:1430-1434, together with profileService.update). Example: a profile has 150 skills and the user accepts 80. `applyAcceptedSkills` succeeds, then `validateProfileInput` rejects the result because `maxSkills` is 200. The service throws a plain `Error`, and `withErrors` turns it into 500 "Something went wrong". Nothing is saved, but the user gets no useful message. Fix: in `applyAcceptedSkills` or the route, check `current.skills.length + added <= PROFILE_LIMITS.maxSkills` and return a 400 `validation_failed` with a clear message. Add a test.

4. **Minor: long pastes are cut off silently, and the 413 path can't be reached from the UI** (page.tsx:558). `maxLength={50_000}` makes the browser drop everything past 50 000 characters on paste. The user is never told that the end of their resume was lost. Fix: remove `maxLength`, show a character count, and block extraction or show an error over the limit, so the user sees the problem.

5. **Minor: the rejected list has no limits on count or name length** (resumeImport.ts:1088-1091, 1109). A non-object item is shown with `String(item)` and is never truncated, so a 10 kB string from the model appears in full. The rejected list itself has no cap. And the `break` at `maxProposals` stops the loop, so confirmed-gap items after that point are never listed as rejected, which partly breaks AC4. Fix: truncate every rejected label to 100 characters, cap the rejected list, and `continue` past the limit instead of `break` so later confirmed-gap items are still listed.

6. **Minor: the prompt-injection test is weak** (resumeImport.test.ts:841-856). It feeds `validateExtraction` a made-up "obeyed" output. It does not send INJECTION_RESUME through the extract route or the prompt builder. And as its own comment admits, Rust stays demonstrated because the injected quote does appear word for word in the resume. AC8 is only partly shown. Fix: add a route-level test that sends INJECTION_RESUME with a stub LLM returning the obeyed output, and assert there is no confirmed-gap, the rejected list is correct, and nothing is saved. Finding 2's minimum-quote rule would also help here.

7. **Minor: test gaps:**
   - AC6: "change status" is never tested in the UI. Only untick and rename are.
   - AC9: the UI test covers only 503, not 502. The route test for 503 does not assert that nothing was saved.
   - AC5: no UI test that a renamed item clashing with an existing skill shows up as "Skipped".

8. **Nit: test pollutes the environment** (src/server/llm/llm.test.ts:1359). The test sets `process.env.LLM_PROVIDER = "fake"` and never removes it, so it can leak into other tests. Use `vi.stubEnv` and `vi.unstubAllEnvs`.

9. **Nit: invalid AI output leaves no server log** (extract/route.ts:95-97). `AiInvalidOutputError` is never logged, so it can't be diagnosed. Log the validator's error message (not the raw output or the resume).

10. **Nit: some 413s carry the wrong message** (extract/route.ts:84). The byte limit of maxChars×4+1024 can be hit before the character check. For example, text full of control characters JSON-escapes to 6 bytes each. The status is still 413, but with the generic "request is too large" message instead of the 50 000-character message. Accept also allows 256 KB, while 100 skills × 1000 characters of multi-byte evidence can go over that. Acceptable, but worth knowing.

11. **Nit: some closing-tag variants are not neutralized** (resumeImport.ts:1059). Only `</resume>` variants are replaced. Fullwidth look-alike characters or an HTML-escaped `&lt;/resume&gt;` get through. This is low risk because the output is validated anyway.

**What checks out**
- The user id comes only from the session, and the isolation test passes a spoofed `userId` in the body.
- Confirmed-gap is refused both at extract and at accept, and the UI never offers it.
- Demonstrated without evidence is refused on the client and the server.
- Existing skills are never overwritten. The code adds "self-reported", then the evidence, then upgrades, which respects the domain rule.
- Raw model output never reaches the client.
- No secrets are in the code.
- The Anthropic stub fails closed.
- The fake LLM is refused in production.

**Acceptance criteria not met or not fully tested**
- AC1: not met (no file loading).
- AC3: met, but the verbatim check is weak (finding 2).
- AC4: partly met. Items after the proposal cap are dropped, not listed (finding 5).
- AC6: status change not tested.
- AC8: only covered by a made-up validator test (finding 6).
- AC9: 502 is not tested in the UI.
- AC10: tested at the route, but the UI truncates silently, so users never see the 413 (finding 4).
- AC2, AC5, AC7: met and tested.

## Resolution

Fixes were made by the writing session and are verified in
`evidence/p3/tdd/issue-3-resume-import/04-after-review-fixes.txt`: 222 tests,
87.2 % lines, typecheck clean, 9 E2E pass.

| # | Severity | Resolution |
| --- | --- | --- |
| 1 | Major | **Fixed.** Added a `.txt`/`.md` file input. The text is read client-side into the textarea, and other extensions get a message. Component test added. |
| 2 | Major | **Fixed.** A quote must be at least 15 characters, mention the skill name, and match the resume case-sensitively (only whitespace may differ). The resume's own wording is returned, not the model's. Four unit tests added. |
| 3 | Minor | **Fixed.** Going over 200 skills now returns `400 validation_failed` with a clear message, and nothing is saved. Any `update()` rejection maps to 400 via `AcceptRejectedError`. Route test added. |
| 4 | Minor | **Fixed.** Removed `maxLength`. The page shows a character count (red when over the limit) and refuses to send over-limit text with an explicit message. Component test added. |
| 5 | Minor | **Fixed.** Rejected labels are capped at 100 characters and the list at 100 items. The loop continues past the proposal cap, so later confirmed-gap items are still listed. Two unit tests added. |
| 6 | Minor | **Fixed (with a recorded limit).** A route-level test now sends `INJECTION_RESUME` through the extract route with a stub model that "obeys" it. It asserts there is one `</resume>` in the prompt, Go and Kubernetes confirmed-gap items are rejected, an invented Rust quote is downgraded, and nothing is saved. **Known limit:** if the injected sentence is copied as the quote, it *is* verbatim text in the user's own document and stays `demonstrated`. The user still has to review and tick it, and nothing is saved automatically. |
| 7 | Minor | **Fixed.** UI tests now cover status change, the server-skipped message, and the 502 error. The 503 route test asserts nothing was saved. |
| 8 | Nit | **Fixed.** `vi.stubEnv` / `vi.unstubAllEnvs` instead of mutating `process.env`. |
| 9 | Nit | **Fixed.** Invalid AI output now logs the validator message server-side (no raw output, no resume text). |
| 10 | Nit | **Accepted.** The status is correct (413). The generic message only appears for pathological escape-heavy input. Accept's 256 KB limit covers realistic use. |
| 11 | Nit | **Deferred.** Output validation is the actual control. Noted for when the real Anthropic provider is enabled. |

Out-of-scope note: `npm run lint` reports 2 warnings in the generated,
gitignored `coverage/` folder when it runs after `test:coverage`. ESLint's
config does not ignore `coverage/`. Not changed here (shared config), so it is
recorded for the CI owner.
