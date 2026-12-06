# Career Center — Project Vision

*Preliminary product direction, not finalized requirements.*

## Problem

Resume analyzers treat the resume as the complete record of a person's
abilities. It isn't: practice such as LeetCode, side experiments, coursework,
and on-the-job skills that never made it onto the page are invisible. The
result is advice that confuses "not written down" with "can't do".

## Vision

Career Center is an evidence-based career planning system that helps a user
understand their current abilities, identify gaps relative to target roles, and
decide what to work on next.

**Design principle:** missing evidence does not imply missing ability.

## Long-term directions

| Direction | Summary |
| --- | --- |
| Career Profile | A continuously updated record of skills, experience, projects, and supporting evidence. |
| Evidence-based Skill Model | Separates demonstrated, self-reported, confirmed-gap, and unknown abilities. |
| Adaptive Career Interview | Asks targeted questions when important information is missing. |
| Career Gap Analysis | Distinguishes knowledge gaps, practical-experience gaps, resume-presentation gaps, and information gaps. |
| Portfolio Evolution | Recommends improving existing projects before suggesting new ones. |
| Career Investment Simulator | Recommends actions given goals, gaps, and available time. |
| Application Tracking | Manages job applications. |

## Scope for Project 3

Only two slices are built in this assignment:

- **T1 — Career Profile & Skill Management** ([spec](tasks/T1-career-profile.md))
- **T2 — Basic Gap Analysis** ([spec](tasks/T2-gap-analysis.md))

Both use deterministic logic and browser-local storage. No accounts, database,
or LLM APIs.

## Relationship to PCC

Career Center may later become a module of the Personal Command Center (PCC).
It must remain independently usable and has no dependency on PCC. Keeping the
domain logic in framework-free modules (`src/lib/`) keeps that option open.
