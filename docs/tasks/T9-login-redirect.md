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

- [ ] Successful sign-in lands on `/profile` by default.
- [ ] A valid return destination in `next` is preserved (including query).
- [ ] Signed-in visitors to `/login` and `/signup` are redirected (to `next`
      when valid, else `/profile`); no redirect loop.
- [ ] Open-redirect protection unchanged or stronger (off-site, `//`, `/\`,
      control characters, `javascript:` all fall back to `/profile`).
- [ ] Failed sign-in, network error, and unconfirmed signup show their message
      and never redirect.
- [ ] Regression tests written first (RED committed before the fix): unit,
      component, and an E2E spec that fails against a production build.
- [ ] Verified on the deployed Vercel + Supabase environment (needs the user;
      no credentials on this machine).

## Out of scope (noted, not changed)

- `SignOutButton` uses the same `router.replace("/login")` + `router.refresh()`
  pair. After sign-out, prefetched private pages may stay in the client router
  cache until a full reload. Worth a separate fix.
