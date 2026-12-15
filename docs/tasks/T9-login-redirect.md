# T9 — Login redirect after successful sign-in (issue 19, bug)

Branch `p3/19-login-redirect`, based on `origin/p3/ab-integration` (7caa918).
Owner: Partner A (auth is A's area).

## Report

Live test on Vercel with real Supabase Auth: sign-in succeeded and the header
switched to the signed-in state, but the page stayed on the login form; the
user had to click **Profile** by hand.

## Diagnosis

`LoginForm` finished a successful sign-in with `router.replace(next)` followed
by `router.refresh()`.

- **Not a navigation race in the router queue.** In the installed Next 16.5
  (`next/dist/client/components/app-router-instance.js`, `dispatchAction`), a
  refresh dispatched while a navigation is pending is _queued behind_ it; only
  a newer navigation discards a pending one. So `refresh()` does not cancel
  `replace()`.
- **Actual cause: a stale prefetched redirect.** In a production build,
  `<Link>` prefetches private pages (for example the home page's module links)
  while the visitor is signed out. The proxy answers those prefetches with a
  redirect to `/login?next=…`, and the client router caches it. After sign-in,
  `router.replace("/profile")` reuses that cached redirect and lands on
  `/login?next=%2Fprofile`; the queued `refresh()` then re-renders the layout
  with the new session cookie, so the header shows the user as signed in.
  `next dev` does not prefetch, which is why dev and the existing E2E suite
  never showed it.
- Reproduced on a local production build with the memory backend (the cause is
  independent of Supabase): `evidence/p3/tdd/issue-19-login-redirect/00-repro-before.txt`.

## Fix

1. After a successful sign-in (or a signup that returns a session), load the
   destination as a **new document** (`window.location.replace`). The
   server sees the new cookies, the client router cache is discarded, and the
   login page does not stay in history.
2. `postLoginPath()` (pure, `src/lib/safeRedirect.ts`) = `safeNextPath()` plus:
   never land on `/login`, `/signup`, `/auth/*` or `/api/*` (prevents loops
   once signed-in visitors are redirected away from the auth pages). Used by
   both pages and re-checked in the form before navigating.
3. `/login` and `/signup` redirect a signed-in visitor to `postLoginPath(next)`
   on the server. If the session cannot be resolved, the form is shown.

## Acceptance criteria

- [x] Successful sign-in lands on `/profile` by default.
- [x] A valid return destination in `next` is preserved (including query).
- [x] Signed-in visitors to `/login` and `/signup` are redirected (to `next`
      when valid, else `/profile`); no redirect loop.
- [x] Open-redirect protection unchanged or stronger (off-site, `//`, `/\`,
      control characters, `javascript:` all fall back to `/profile`).
- [x] Failed sign-in, network error, and unconfirmed signup show their message
      and never redirect.
- [x] Regression tests written first (RED committed before the fix): unit,
      component, and an E2E spec that fails against a production build.
- [ ] **Open:** verified on the deployed Vercel + Supabase environment (needs the user;
      no credentials on this machine).

## Out of scope (noted, not changed)

- `SignOutButton` uses the same `router.replace("/login")` + `router.refresh()`
  pair. After sign-out, prefetched private pages may stay in the client router
  cache until a full reload. Worth a separate fix.
- `scripts/format-check-changed.mjs` exits 1 on Windows before Prettier runs
  (`execFileSync("npx")` needs a shell there); CI on Linux is unaffected.
- `scripts/cli.test.mjs` (format-check tests) fails on this machine with
  `EPERM` creating a symlink (Windows privilege).

## Evidence (`evidence/p3/tdd/issue-19-login-redirect/`)

| File                                                                      | What                                                         |
| ------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `00-repro.cjs`, `00-repro-before.txt`                                     | Diagnosis repro on a production build, before the fix        |
| `01-red.txt`, `01-red-e2e-production-build.txt`                           | RED: unit/component, and E2E against a production build      |
| `02-green.txt`, `02-green-e2e-production-build.txt`, `02-repro-after.txt` | GREEN, same commands                                         |
| `03-validation.txt`, `04-validation-rerun.txt`                            | typecheck, lint, tests, coverage, E2E (dev); see notes in 04 |
| `05-e2e-full-production-build.txt`                                        | Whole E2E suite against the fixed production build           |

No refactor commit: nothing worth restructuring after GREEN.

## Live verification on Vercel + Supabase (to be done by a partner)

Use a fictional test account. After deploying this branch (preview) or main:

1. Signed out, open `/`, then click **Sign in** in the header. Sign in.
   Expect: lands on `/profile` (heading "Career Profile"), header signed in.
2. Signed out, click **Career Interview** on the home page (lands on
   `/login?next=%2Finterview`). Sign in. Expect: `/interview`.
3. Signed in, open `/login`, `/signup`, `/login?next=%2Fjobs`, and
   `/login?next=%2F%2Fevil.example`. Expect: `/profile`, `/profile`, `/jobs`,
   `/profile`.
4. Wrong password. Expect: "Email or password is incorrect.", stays on `/login`.
5. Sign up with a new address (email confirmation on). Expect: "Check your
   email…", no redirect.

Record results (and sanitized screenshots, no emails or keys) under
`evidence/p3/production/`.
