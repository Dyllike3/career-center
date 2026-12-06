# T2 — Basic Career Gap Analysis

**Status:** Not started (second `/implement-feature` evaluation task, Skill V2).
Depends on T1's Career Profile data model.

## Goal

Let the user enter the skills a target role requires and compare them with
their Career Profile. The result separates what is demonstrated, what is only
claimed, what is a confirmed gap, and what is still unknown, and lists what
needs clarification. **Missing information is never classified as a confirmed
gap.**

## User stories

- As a user, I can enter a target role name and the skills it requires.
- As a user, I can see how each required skill matches my profile.
- As a user, I can see which items need more information from me, so I know
  what to clarify next.

## Classification rules (deterministic)

For each required skill, find a profile skill with the same normalized name
(trimmed, case-insensitive):

| Profile state | Result category |
| --- | --- |
| Match with status `demonstrated` (has evidence) | **Demonstrated** |
| Match with status `self-reported` | **Self-reported** (needs evidence) |
| Match with status `confirmed-gap` | **Confirmed gap** |
| Match with status `unknown` | **Unknown** (needs clarification) |
| No matching profile skill | **Unknown** (needs clarification) — *not* a gap |

"Needs clarification" = every Unknown item, plus Self-reported items that lack
evidence.

## Acceptance criteria

1. A Gap Analysis page is reachable from the home page.
2. The user can enter a target role name and a list of required skills (add and
   remove individual requirements). Blank and duplicate requirements are
   ignored or flagged.
3. The page reads the Career Profile created in T1 (same persisted data).
4. Each requirement is shown in exactly one of the four categories above,
   following the classification rules.
5. A required skill missing from the profile is shown as Unknown / needs
   clarification, never as a Confirmed gap (covered by a dedicated test).
6. A "Needs clarification" list is shown with a short prompt per item (e.g.
   "Do you have experience with Docker? Add it to your profile with evidence.").
7. Summary counts per category are displayed.
8. With an empty profile, every requirement is Unknown and the page explains
   that the profile is empty.
9. The target role and requirements persist across refresh.
10. Unit tests cover the classification logic, including the missing-skill
    rule; at least one Playwright e2e test covers profile → requirements →
    results.

## Non-goals

- Fuzzy/semantic skill matching or synonyms (e.g. "JS" vs "JavaScript").
  Document this as a limitation.
- Job-posting parsing, LLM analysis, learning-plan generation.
- Weighting or scoring requirements.
