# T1 — Career Profile and Skill Management

**Status:** Not started (first `/implement-feature` evaluation task, Skill V1)

## Goal

Give users a basic Career Profile page where they can maintain a list of skill
records, attach supporting evidence, and mark how well-established each skill is.
The model must keep "no evidence yet" separate from "confirmed gap".

## User stories

- As a user, I can add a skill (e.g. "TypeScript") so my profile reflects what I
  know.
- As a user, I can attach evidence to a skill (e.g. "Built Career Center in
  TypeScript", a link, a course) so claims are backed by something concrete.
- As a user, I can mark a skill's status so the system knows what is proven,
  claimed, missing, or unknown.
- As a user, I can edit or remove a skill when it changes or was entered by
  mistake.
- As a user, my profile is still there after I refresh the page.

## Skill status vocabulary

| Status | Meaning |
| --- | --- |
| `demonstrated` | Backed by at least one piece of evidence. |
| `self-reported` | The user says they have it; no evidence recorded yet. |
| `confirmed-gap` | The user has explicitly confirmed they lack this skill. |
| `unknown` | Not yet assessed. Default when nothing is known. |

## Acceptance criteria

1. A Career Profile page is reachable from the home page.
2. The user can add a skill with a name and a status; the name is required and
   whitespace-only names are rejected with a visible message.
3. The user can add one or more evidence items (free text, optional URL) to a
   skill, and remove an evidence item.
4. The user can edit a skill's name and status.
5. The user can remove a skill.
6. The four statuses above are visibly distinguished in the list.
7. A skill cannot be `demonstrated` without at least one evidence item. If the
   last evidence item is removed, the status no longer claims `demonstrated`
   (the UI explains what happened); it must **not** become `confirmed-gap`.
8. Duplicate skill names (case-insensitive, trimmed) are prevented or clearly
   flagged.
9. Skill records persist across page refreshes (browser `localStorage` is
   acceptable).
10. Corrupt or missing stored data does not crash the page; it falls back to an
    empty profile.
11. Unit tests cover the profile logic (add/edit/remove, status rules,
    persistence parsing); at least one Playwright e2e test covers add → refresh
    → still present.

## Non-goals

- Accounts, authentication, server-side storage, multi-device sync.
- Resume import/parsing, LLM assistance.
- Proficiency levels or skill taxonomies beyond a free-text name.

## Notes

- Use deterministic logic only; no external APIs.
- The data model will be reused by T2 (gap analysis), so keep it in a pure
  module under `src/lib/`.
