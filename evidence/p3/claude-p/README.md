# Local `claude -p` review and Claude CI authentication (2026-12-14 PT)

## Local headless run (genuine, not a GitHub Actions run)

- CLI: `C:\Users\<user>\.local\bin\claude.exe`, `2.1.346 (Claude Code)`. It is not on the Git Bash PATH, so it was called by its absolute path.
- Auth: `claude auth status` reported `loggedIn: true`, `authMethod: claude.ai`, `planTier: pro` (a school-provided claude.ai seat). Email, org IDs and token values were not recorded. No API key was used and no API credits were bought.
- Command (see [run-meta.txt](run-meta.txt)): `git diff c7dea63...9475c2f | claude -p "<the ai-review.yml C.L.E.A.R. prompt, adapted to stdin>" --allowedTools "Read,Grep,Glob" --max-turns 12 --output-format text`. These are the same read-only tool limits as `.github/workflows/ai-review.yml`; no shell was available to the reviewer.
- Started 21:54:04, ended 21:55:18 PT, exit 0. Output: [pr-32-claude-p-review.md](pr-32-claude-p-review.md), unedited. Its verdict was **REQUEST CHANGES**. [stderr.txt](stderr.txt) contains only a sign-in expiry warning.
- Caveat the reviewer itself recorded: docs were being edited in this checkout while it ran (the REVISE doc fixes on `p3/21-final-delivery`). Its doc findings describe the tree at that moment.

This proves that a non-interactive Claude Code review works locally under the owner's subscription login. **It does not prove that the GitHub Actions workflow runs.** `ai-review.yml` has never run, and it is still gated by `vars.AI_REVIEW_ENABLED == 'true'` and `secrets.ANTHROPIC_API_KEY`.

## Supported CI authentication (official docs; checked 2026-12-14 by a claude-code-guide sub-agent)

- `anthropics/claude-code-action@v1` accepts `anthropic_api_key`, **or** `claude_code_oauth_token` ("OAuth token for authenticating with a Claude subscription, generated with `claude setup-token`"), or Bedrock/Vertex/Foundry/workload identity inputs. Sources: https://code.claude.com/docs/en/github-actions.md, `action.yml` in anthropics/claude-code-action.
- `claude setup-token` creates a one-year OAuth token. It is not saved anywhere; the user stores it as `CLAUDE_CODE_OAUTH_TOKEN`. The docs say it "requires a Pro, Max, Ultra, Team, or Enterprise plan" and is meant for "CI pipelines and scripts where browser login isn't available". Source: https://code.claude.com/docs/en/authentication.md.
- `/install-github-app` can create the subscription token and save it as a repository secret. It needs github.com, `gh auth login`, and repository admin rights. Source: https://code.claude.com/docs/en/github-actions.md.
- **The docs are silent on Education or school-managed seats, and on whether an organization admin must allow CI use of a personal subscription token.** For organization-wide secrets the docs recommend an API key, because an OAuth token "is tied to the subscription of the person who ran `claude setup-token`".

### Decision

Eligibility of the school seat for unattended CI use is **not confirmed** by the docs. This session therefore did **not** run `claude setup-token` and did **not** change the workflow, any secret, or any repository variable. No cached credential was read or extracted.

### Owner action, only if the school's policy permits CI use of the seat

1. Run `claude setup-token` yourself, locally, and copy the token directly into GitHub, never into chat: Settings → Secrets and variables → Actions → New repository secret `CLAUDE_CODE_OAUTH_TOKEN`.
2. Approve a one-line workflow change: replace `anthropic_api_key: ${{ secrets.ANTHROPIC_API_KEY }}` with `claude_code_oauth_token: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}`. Keep the read-only `--allowedTools "Read,Grep,Glob"`, the fork/bot guards and `--max-turns 12`.
3. Set the repository variable `AI_REVIEW_ENABLED=true` for one test PR only, capture the job log and the sticky comment, then set it back to `false`. Recurring reviews need separate approval.
