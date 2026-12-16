# Building Career Center: evidence before inference

**Paired technical article — ready for both authors to review and personalize.** Prepared using repository evidence with AI assistance. Confirm both bylines and personal observations before external publication.

**Project:** [Career Center](https://career-center-xi.vercel.app) · [Source code](https://github.com/Dyllike3/career-center) · [Release PR #26](https://github.com/Dyllike3/career-center/pull/26)

Career preparation is often treated as a binary checklist: either a candidate has a skill or does not. We designed Career Center around a more careful distinction. A skill may be demonstrated with evidence, self-reported, explicitly confirmed as a gap, or unknown. An omitted resume keyword should not automatically become evidence of inability. This principle connects our profile, interview, job analysis and planning features.

## One workflow, two feature areas

Partner A focused on authentication, the Career Profile, resume proposals, adaptive interview and experience/project management. Partner B focused on saved jobs, requirements, saved-job Gap Analysis, portfolio recommendations, time-budgeted plans and application tracking, as well as CI and review tooling. Both sets of features share TypeScript contracts. The integration made Portfolio read the same authenticated project service that Experiences & Projects uses, instead of maintaining two different project inventories.

Next.js App Router supplies the UI and route handlers; pure domain rules and validators live under src/lib; server services and repositories live under src/server. Memory storage and deterministic model responses are isolated to development and testing. Production uses Supabase Auth, PostgreSQL and row-level security. User identity comes from the authenticated session, not from a client-supplied owner ID. Proposals are never persisted automatically: a user must select them. The [Mermaid architecture](architecture.md) and API contracts document these boundaries.

## Making AI-assisted development reproducible

Claude Code was not simply asked to generate an entire application. Modular CLAUDE.md imports define the architecture, coding conventions, tests and security requirements. The implement-feature skill evolved from V1 to V3; real skill runs by both partners are retained. PreToolUse hooks guard risky actions and protected files, while a PostToolUse hook runs lint checks. Playwright MCP allows a separate browser session to exercise actual behavior. A review skill and reviewer/security agent definitions encode C.L.E.A.R.: Context, Logic, Evidence, Architecture and Risk.

The repository distinguishes a skill definition, a simulation and a real invocation. It also records the handoff from Claude Code to Codex after an individual usage limit, rather than attributing every later tool call to Claude. Separate AI reviewer contexts supplied findings for writers to address. Human decisions and approvals remain a separate part of the record.

## Testing the assumptions

Several features retain genuine test-first commits, including authentication (69bb0ef → 1b88bdb → ce43ad7), Resume Import (1fb251f → b8416ae → 687335c) and saved-job Gap Analysis (3e0977d → 2970e49 → 44ac106). This makes a test failure observable before implementation, followed by a passing test and a structural refactor where one actually occurred.

Deployment testing uncovered defects that green unit tests did not rule out. Partner A manually registered, followed a confirmation link that redirected to localhost, and found an intermittent login-navigation problem. A human-directed Claude Code Playwright MCP session then recorded 53 passed checks and 13 distinct bugs on the earlier staging build. An invalid evidence URL could prevent future profile saves; a shared browser key could retain a prior user's target role. Regression fixes addressed these and other issues, including destructive-action confirmation, stale project links, mobile navigation and signup messages. Two independent AI reviews identified further validation and account-enumeration concerns. [The original QA report](https://github.com/Dyllike3/career-center/blob/089d956d175c872ddb7bdd2629950de99a2a38a2/evidence/p3/deploy/qa/README.md) preserves the failures and distinguishes them from subsequent regression results.

## From CI to a real deployment

The combined candidate passed 737 automated tests, 30 Playwright E2E cases and 94.98% line coverage, exceeding the 70% gate. GitHub Actions checked formatting, lint, types, coverage, E2E, dependencies, secrets, production build and CodeQL. Earlier formatting, dependency-review and security failures are preserved, including the correction to the separate CodeQL check. None was solved by lowering a gate.

The team applied the database migrations and a least-privilege correction. Eight live SQL isolation groups passed across 11 RLS-enabled tables, with fixture accounts rolled back. The main merge automatically produced a READY Vercel deployment. Twenty application-session-free HTTP probes verified the home/auth pages, protected redirects and 401 API responses. [Release evidence](../evidence/p3/deploy/production-release-2026-12-14.md) links the exact versions, commands and observed results.

There are important limits. Automated CI uses memory/fake-provider tests; SQL isolation tests are not an authenticated browser test. A later OpenAI integration adds a real server-only Responses client with strict structured outputs and a persistent demo quota. The latest main CI passed 749 tests and 30 E2E at 94.91% line coverage. Production is READY with OpenAI selected. On December 14 a signed-in browser run with fictional data used two real extractions: both returned validated proposals that were saved only after explicit selection. The same run found a real-model gap that the fake provider had hidden: extracted requirement names such as "Experience with React" never match a profile skill named "React", so saved-job analysis reports them as Unknown ([QA record](../evidence/p3/final-qa/README.md)). Failures never silently fall back to fake output. The AI PR-review job remains skipped. The owner reports successful production access/login after correcting the Site URL. Fresh signup email and complete two-account production validation still require verification. Remaining human review confirmations were deferred while the technical release proceeded.

The key lesson is that an AI-generated change is not a verified feature simply because it compiles. Versioned tests, independent review, explicit human decisions and evidence from the real deployment let us distinguish what works from what remains unverified. Career Center applies the same principle to its users' skills and to its own development process.

**Before publication:** both partners verify attribution, add genuine personal observations in their own words, confirm current limitations/production access, and publish the article at a stable public URL. This draft alone is not a claim of jointly authored publication.
