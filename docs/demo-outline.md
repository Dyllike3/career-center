# Demo video: preliminary outline

Status: **draft for both partners, 2026-12-13.**
- Partner A drafted it with Claude Code. Partner B adds their segments.
- Record against the **deployed** app once `production-setup.md` §3 is verified. Until then, use `npm run dev` (memory backend), and say so on screen.
- Use only fictional data: Alex Rivera, Example Corp. Never show keys, `.env` files, or real email inboxes.

Target length is about 8–10 minutes. Times are suggestions.

## 1. Problem and idea (0:00–0:45, both)

- Career advice usually assumes that missing evidence means missing skill.
- Career Center separates *demonstrated*, *self-reported*, *confirmed gap* and *unknown*.
- The AI only proposes; the user decides.
- Show the home page and the architecture diagram (`docs/architecture.md`, Mermaid).

## 2. Partner A features (0:45–4:30)

| Time | Feature | What to show |
| --- | --- | --- |
| 0:45 | Sign-up / sign-in | Sign up as `alex.rivera@example.com`. If shown on the deployed app: the email-confirmation link lands on `/profile` (T8). Mention that private pages redirect when signed out. |
| 1:15 | Career Profile | Add "TypeScript" (Unknown). Add evidence → it can become Demonstrated. Remove the evidence → it is *never* turned into a confirmed gap. |
| 2:00 | Resume Import | Paste the fictional resume → review the proposals → tick two → only those are added. Point out the quote shown for each Demonstrated proposal. On the deployed app the AI is deliberately off; show the "unavailable, nothing saved" message and explain why (§4 of `production-setup.md`). |
| 2:45 | Adaptive Interview | Questions come only from Unknown / unproven skills. Answer "I've used it" with an example → it becomes a pending proposal → reload → Accept → the Profile shows the evidence. Reject another proposal → nothing changes. |
| 3:30 | Experience & Projects | Add an internship and a project linked to TypeScript → reload. TypeScript's status is unchanged: linking is context, not evidence. |
| 4:00 | Isolation | A second browser shows user B with an empty profile. |

## 3. Partner B features (4:30–7:00, Partner B fills in)

These are placeholders. Partner B writes and records their own segments.
- Job Center and JD parsing
- Gap Analysis per target job
- Portfolio recommendations, which can read A's projects (`projectService.list`)
- Career Planner
- Application Tracker

## 4. How we built it with Claude Code (7:00–9:00)

| Topic | Partner A material (evidence) |
| --- | --- |
| Modular `CLAUDE.md` + auto-memory | `CLAUDE.md` `@imports`. `evidence/p3/memory/02-recall-2026-12-13.md`: a later session recalled the approval and ownership memories. |
| Skill `/implement-feature` V1→V3 | `docs/skill-iteration.md`. The T6 run: `evidence/p3/skills/T6/` (report, transcript). |
| Hooks | `guard-bash` blocking a push, and a false positive caught on 2026-12-13 (described in `claude-workflow.md`). `lint-changed` feedback. |
| TDD | Commit history RED → GREEN → REFACTOR for #2, #3, #4 and #6 (`evidence/p3/README.md`). |
| Writer/reviewer + C.L.E.A.R. | An independent review and its resolution table (`evidence/p3/reviews/T7-ai-review.md`). |
| MCP | Playwright MCP browser checks (`evidence/p3/skills/T6/browser-check.md`, `evidence/p3/tdd/T7/browser-check.md`). |
| Worktrees | `evidence/p3/worktrees/log.md`: parallel worktrees per feature. |
| Partner B | `/review-pr` skill, reviewer/security agents, CI/CD with its gates. |

## 5. Wrap-up (9:00–9:30, both)

- What we would do next:
  - the real AI provider, once approved, with rate limiting;
  - a review of the planted-quote limitation.
- The deployed URL.

## Before recording

- [ ] Deployment verified (`production-setup.md` §3), or the video says "local dev".
- [ ] Fresh fictional accounts. Browser zoom ~125%. Notifications off.
- [ ] No terminal shows `.env*` or keys.
