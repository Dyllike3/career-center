# Parallel worktrees — final delivery (2026-12-14 PT)

Base: `p3/21-final-delivery` @ 9475c2f (= origin/main 9475c2f).

```
$ git worktree add ../career-center-wt/home-modules -b p3/21a-home-modules p3/21-final-delivery  # 2026-12-14T21:51:52-08:00
Preparing worktree (new branch 'p3/21a-home-modules')
HEAD is now at 9475c2f Merge bounded OpenAI demo extraction (#32)
$ git worktree add ../career-center-wt/quota-route-tests -b p3/21b-quota-route-tests p3/21-final-delivery  # 2026-12-14T21:51:53-08:00
Preparing worktree (new branch 'p3/21b-quota-route-tests')
HEAD is now at 9475c2f Merge bounded OpenAI demo extraction (#32)
```

## Simultaneous execution (actual commit times, PT, `git log --date`)

Each worktree was driven by its own background Claude Code sub-agent (general-purpose), launched in the same message at about 21:52 and running at the same time. Only the home agent ran E2E, because port 3100 is shared.

| Time | `p3/21a-home-modules` (`../career-center-wt/home-modules`) | `p3/21b-quota-route-tests` (`../career-center-wt/quota-route-tests`) |
| --- | --- | --- |
| 21:52:27 | start (`date -Iseconds`), `npm ci` | start (`date -Iseconds`), `npm ci` |
| 21:53:08 | `668d700` test(home): RED | |
| 21:53:43 | `2bd40ac` feat(home): GREEN | |
| 21:53:53 | `2b13b66` refactor(home): Prettier | |
| 21:54:14 | (running full validation and E2E) | `9772037` test(llm): quota 429 assertions |
| 21:54:36 | | `3a707af` docs(llm): evidence |
| 21:56:40 | `2d86165` docs(home): evidence | |

Why these two: both came from real findings in this session. The home page listed only 5 of 9 modules (production QA, QA-2, Partner A's app shell), and the quota 429 path was untested (/review-pr finding S2). They touch disjoint files (`src/app/page*` vs `src/server/llm/openai.test.ts` and `src/app/api/resume-import/resume-import.test.ts`).

Integration: both merged with `--no-ff` into `p3/21-final-delivery` (no conflicts); full gates were then run on the merged tip (see `evidence/p3/final-delivery/`). The worktrees are kept until the branches are merged upstream (`git worktree remove` afterwards).
