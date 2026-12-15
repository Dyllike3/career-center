# Testing Strategy

## Layers

| Layer | Tool | Location | What it covers |
| --- | --- | --- | --- |
| Unit | Vitest | `src/lib/**/*.test.ts` | Pure domain logic and validators: evidence rules, gap classification, profile input validation, AI output validation. Most edge cases live here. |
| Integration | Vitest | `src/server/**/*.test.ts`, `src/app/api/**/*.test.ts` | Services + in-memory repository + fake auth/LLM; route handlers called with real `Request` objects (auth required, body validation, user isolation, envelope shape). |
| Component | Vitest + Testing Library (jsdom) | `src/app/**/*.test.tsx` | Page behavior with `fetch` mocked at the boundary. |
| E2E | Playwright | `e2e/*.spec.ts` | Full user flows in Chromium against `next dev` on port 3100 with `CAREER_CENTER_BACKEND=memory` and `LLM_PROVIDER=fake`. |
| Agent browser checks | Playwright MCP | `.mcp.json` | Exploratory checks during development; screenshots copied to `evidence/p3/`. |

## Commands

```
npm test              # unit + integration + component
npm run test:coverage # same, with v8 coverage report in coverage/
npm run test:e2e      # Playwright (starts its own dev server on :3100)
```

## TDD (RED → GREEN → REFACTOR)

For TDD features:

1. Write tests from the acceptance criteria. Run them; confirm they fail **for
   the intended reason** (missing module/function or wrong behavior, not a
   typo). Save the failing output to `evidence/p3/tdd/<feature>/01-red.txt`.
2. Commit: `test(<scope>): RED — <what the tests specify>`.
3. Implement the minimum to pass. Run; save `02-green.txt`. Commit
   `feat(<scope>): GREEN — …`.
4. Refactor with tests green; save `03-refactor.txt`. Commit
   `refactor(<scope>): …`.

Never rewrite history to manufacture a RED commit after the fact.

Planned TDD features: F1 auth & isolation (A), F5 resume import validation and
human approval (A), F6 adaptive interview (A), plus at least one Partner B
feature (to be agreed).

## Test data

Fictional people and companies only (e.g. "Alex Rivera", "Example Corp").
Never commit real resumes. Fixtures for resume import live in
`src/lib/fixtures/`.

## Coverage

Target ≥ 70 % lines (80 % where practical) over `src/lib` and `src/server`
and route handlers. Enforcement in CI is Partner B's task; the
`test:coverage` script and v8 provider are set up by Partner A.

## Known test-environment notes

- The in-memory repository is process-global so it survives across route
  handler calls in `next dev`; tests reset it with `resetMemoryBackend()`.
- E2E sign-in uses the dev login form (memory backend). The Supabase sign-in
  path has no automated test until a test project exists.
