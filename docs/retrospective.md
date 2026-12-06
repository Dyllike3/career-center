# Retrospective — Custom Skill & MCP Integration

Project 3 built Career Center's two slices, T1 (Career Profile) and T2 (Gap
Analysis), with a custom `/implement-feature` skill and the Playwright MCP
server. This note is drawn from the recorded runs in
[skill-iteration.md](skill-iteration.md) and [evidence/](../evidence/README.md),
not from intentions.

## 1. How `/implement-feature` changed the workflow

**It made the work predictable.** Both tasks went through the same steps:
requirements, exploration, file plan, implementation, tests, validation,
acceptance review and report. Because the skill copies the spec's acceptance
criteria into a checklist at the start and ends with a per-criterion table, "is
it done?" became a lookup instead of a judgment call. Every criterion in both
reports cites a test name, file or observed behavior.

**It asked at the right moment.** V1's best behavior came in Phase 1. T1 never
said what a `demonstrated` skill becomes when its last evidence is removed. The
skill stopped and asked one question (answer: `self-reported`) before any code
was written. That protected the project's core rule, *missing evidence is not
a confirmed gap*, at the point where it was most likely to be broken.

**V1's weak spots were at the edges, not in the middle.** Implementation was
fine. The problems were in the surrounding discipline:

- Two test failures came from accessible names: a hidden span collapsed to
  "RemoveDocker", and Playwright's substring match made "Status" also hit
  "Statuses".
- The final validation was not re-run on the untouched tree.
- Three design choices were left in a one-line progress note.
- The plan drifted from the file table without being reported.
- The report wrongly said the evidence URL "must be filled in".
- No evidence was saved.

None of these were caught inside the run; all were found afterwards by reading
the transcript.

**V2 turned each of those into a step**, and only those. Eight changes (C1–C8)
each cite the observation behind them. On T2:

- the name check before tests led to zero test failures;
- the final pass was saved verbatim;
- the accuracy check caught a wrong test count (24 vs 23) before the report
  was saved;
- the assumptions (A1–A6) and a plan-vs-actual table were in the report;
- the evidence folder was written during the run.

**The caveat.** V2 was written and executed in the same session by the same
model, and T2 reused T1's patterns. So not all of the improvement can be
credited to the skill text. The clearer claim is that each new instruction was
followed and left an artifact that can be checked.

**The broader lesson.** A skill is most useful as a checklist for the things a
capable agent forgets *after* the code works: re-running checks, keeping the
report honest, and saving evidence. It adds less as a coding guide.

## 2. What the Playwright MCP integration enabled

Before MCP, "the UI works" meant "the tests pass". The tests check behavior
but never *look* at the page. The V1 report admitted the T1 page had never been
seen in a browser, even though the status-badge criterion (AC6) is visual.

With Playwright MCP, the agent drove the real app in Chrome the way a user
would. In the T2 run it made 45 tool calls:

- built a profile with one skill per status;
- watched "Demonstrated" become selectable only after evidence was added;
- entered a target role and five requirements;
- read the accessibility snapshot to check each category and the counts
  (1/1/1/2);
- confirmed a duplicate was rejected;
- reloaded to confirm the data persisted;
- deleted a profile skill to show that removing information turns a Confirmed
  gap into Unknown, not the reverse.

That last check matters for this domain, and it took one click instead of a new
test file.

Three side benefits stood out:

- **Accessibility as a by-product.** The MCP tools target elements by role and
  name, the same way the tests do, so the snapshot doubles as an accessibility
  review. Every control had a usable name, and the agent never needed
  coordinates or CSS selectors.
- **Evidence for free.** Each tool result includes the Playwright code it ran,
  so the tool-call log is itself a readable, repeatable script. Screenshots
  came from the same calls.
- **It showed something the unit tests couldn't.** The snapshot exposed
  Next.js's route-announcer `alert` node, which jsdom never renders. That is a
  real trap for future `getByRole("alert")` locators.

One gap remains. The command-line `claude mcp list` still shows the server as
"⏸ Pending approval", because the CLI's project-server approval was never
given. The desktop session used the server without it. That approval is a user
step and is listed as incomplete.

## 3. What to build next

**Hooks** (automatic, not left to the agent to remember):

- A `PostToolUse` hook on `Edit`/`Write` under `src/` that runs `npm run
  typecheck` and `npm run lint` and returns failures right away. V1's late test
  failures would have surfaced earlier.
- A `Stop` hook that blocks ending an `/implement-feature` run if
  `evidence/skill-vN/README.md` was not updated in this session. That enforces
  C7 mechanically instead of by instruction.
- A pre-commit check that refuses `.claude/settings.local.json`, `.env*` and
  anything outside `evidence/` that looks like personal resume data. This
  backs up the CLAUDE.md rule.

**Sub-agents:**

- A **report reviewer** that gets only the diff, the spec and the draft report
  (not the implementer's reasoning) and checks each claim. V1's URL error and
  V2's test-count error were both caught only by re-reading; a reviewer that
  doesn't share the author's assumptions is the natural home for C6.
- A **browser verifier** that runs the MCP walkthrough from the acceptance
  criteria in parallel with the final validation pass, and returns only
  screenshots and pass/fail per criterion. This keeps 45 tool results out of
  the main context.

**Skills:**

- `/capture-evidence`: render the session transcript, save the final
  validation output, and index screenshots. This is the mechanical part of
  Phase 10, which is the same every time.
- `/implement-feature` V3: the four small fixes from the V2 run (N2, N9, N10,
  N11): reword the blocking rule for new storage keys, stop the dev server
  after the browser check, warn about the route announcer, and respect
  standing commit approval. Then evaluate it in a fresh session to remove the
  same-session confound noted above.
