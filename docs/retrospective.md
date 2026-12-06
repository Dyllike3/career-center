# Retrospective — Custom Skill & MCP Integration

Project 3 built Career Center's T1 (Career Profile) and T2 (Gap Analysis) with
a custom `/implement-feature` skill and the Playwright MCP server. Everything
below comes from the recorded runs in [skill-iteration.md](skill-iteration.md)
and [evidence/](../evidence/README.md).

## 1. How `/implement-feature` changed the workflow

**It made the work predictable.** Both tasks followed the same phases. The
spec's acceptance criteria became a checklist at the start and a
per-criterion table at the end, so "is it done?" became a lookup. Each
criterion cites a test, a file or an observed behavior.

**It asked at the right moment.** T1's spec never said what a `demonstrated`
skill becomes when its last evidence is removed. V1 stopped and asked one
question before writing code (answer: `self-reported`). That protected the
core rule, *missing evidence is not a confirmed gap*, at the point where it
was most likely to break.

**V1's weak spots were at the edges.** Implementation was fine; the
discipline around it wasn't:

- two test failures from accessible names ("RemoveDocker"; "Status"
  matching "Statuses");
- no final re-run on the untouched tree;
- design choices left in a progress note, and plan drift not reported;
- a false line in the report (the evidence URL "must be filled in");
- no evidence saved.

All of these were found afterwards by reading the transcript.

**V2 turned each of those into a step, and only those** (C1–C8, each citing
its observation). On T2:

- the name check before tests led to zero failures;
- the final pass was saved verbatim;
- the accuracy check caught a wrong test count before the report was saved;
- the assumptions and a plan-vs-actual table were in the report;
- evidence was written during the run.

V2 was written and run in the same session, and T2 reused T1's patterns, so
not all of the gain belongs to the skill text. **The lesson:** a skill pays off
most as a checklist for what an agent forgets *after* the code works.

## 2. What the Playwright MCP integration enabled

Before MCP, "the UI works" meant "the tests pass", and the V1 report admitted
the T1 page had never been seen in a browser. With Playwright MCP, the agent
used the real app in Chrome. In 45 tool calls it:

- built a profile with one skill per status;
- watched "Demonstrated" become selectable only after evidence was added;
- entered a role with five requirements and read the accessibility snapshot
  to check categories and counts (1/1/1/2);
- confirmed a duplicate was rejected and the data survived a reload;
- deleted a profile skill to show a Confirmed gap becomes Unknown, not the
  reverse (one click instead of a new test).

Side benefits:

- **Accessibility review.** The tools target elements by role and name, as the
  tests do, so the snapshot doubled as an accessibility check. No coordinates
  or CSS selectors were needed.
- **Free evidence.** Each tool result includes the Playwright code it ran, so
  the log is a repeatable script.
- **A real-browser finding.** The snapshot exposed Next.js's route-announcer
  `alert` node, which jsdom never renders.

The standalone CLI only connected later. It first had no approval, then a
rejection recorded in local settings, and `claude` wasn't on PATH. After
re-approval, `claude mcp list` showed `✔ Connected`. Approval state is per user,
so it's worth checking before relying on a server.

## 3. What to build next

**Hooks:**

- `PostToolUse` on edits under `src/` that runs typecheck and lint, so
  failures surface immediately.
- A `Stop` hook that blocks ending an `/implement-feature` run if
  `evidence/skill-vN/README.md` wasn't updated, enforcing C7 mechanically.
- A pre-commit check that refuses `.claude/settings.local.json`, `.env*` and
  personal resume data.

**Sub-agents:**

- A **report reviewer** that sees only the diff, the spec and the draft
  report. Both report errors (V1's URL line, V2's test count) were caught only
  by re-reading.
- A **browser verifier** that runs the MCP walkthrough in parallel with the
  final validation and returns screenshots plus pass/fail per criterion,
  keeping dozens of tool results out of the main context.

**Skills:**

- `/capture-evidence` for Phase 10's mechanical part: render the transcript,
  save the validation output, index screenshots.
- `/implement-feature` V3 with the four fixes from the V2 run (N2, N9–N11:
  blocking-rule wording, stopping the dev server, the route announcer,
  standing commit approval), evaluated in a fresh session to remove the
  same-session confound.
