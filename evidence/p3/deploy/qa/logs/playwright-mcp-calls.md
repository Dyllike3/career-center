# Playwright MCP tool calls — 2026-12-14

All against https://career-center-7fv87aep7-dyllike-5514.vercel.app (`<app>`).
Credentials are omitted. The full call/response transcript is in the Claude Code session.

## Run 1 (blocked)
1. `browser_navigate <app>` → redirected to `vercel.com/login` (Deployment Protection).
2. `browser_take_screenshot` → `screenshots/01-vercel-deployment-protection.png`.
3. `browser_network_requests` → only vercel.com/Google/Sentry requests, no app requests.

## Run 2 (after the user signed in to Vercel in the Playwright window)
| Step | Tools | Purpose |
| --- | --- | --- |
| Inventory | `browser_navigate /`, `browser_snapshot`, `browser_evaluate` (fetch probe of pages and APIs, signed out) | Features, 401/404 map |
| Auth | `browser_navigate /profile` (→ `/login?next=`), `browser_click` Create an account, `browser_fill_form`, `browser_network_request` (signup 401 body), `browser_fill_form`/`browser_click` wrong + right password, `browser_wait_for`, `browser_navigate /login` | A1–A7 |
| Baseline | `browser_evaluate` GET me/profile/experiences/projects/interview answers | Confirm the account was empty |
| Profile | `browser_click`, `browser_type`, `browser_select_option`, `browser_run_code_unsafe` (scripted UI fills, selects and clicks with `waitForResponse`) | P1–P17 |
| Experience | `browser_navigate /experience`, `browser_run_code_unsafe`, `browser_click` Edit | X1–X10 |
| Interview | `browser_navigate /interview`, `browser_click` "I've used it", `browser_run_code_unsafe`, `browser_evaluate` (server length check) | I1–I11 |
| Gap Analysis | `browser_navigate /gap-analysis`, `browser_run_code_unsafe` | G1–G7 |
| Resume Import | `browser_navigate /resume-import`, `browser_run_code_unsafe` | R1–R4 |
| Mobile | `browser_resize 375×812`, `browser_run_code_unsafe` (overflow measurement + screenshots 16–21), `browser_resize 1280×900` | U1–U2 |
| Console | `browser_console_messages level=warning all=true` → sanitized into `console-app-errors.txt` | U3 |
| Logout | `browser_run_code_unsafe` (sign out, page/API probes, localStorage, back button, sign-in with `next`, open-redirect values), `browser_evaluate` (`/auth/confirm` probes), `browser_take_screenshot` 22–23 | A8–A12, A6, A2 |
| Cleanup | `browser_run_code_unsafe` (delete experience/projects, clear target role, remove skills, final API state) | Cleanup |
