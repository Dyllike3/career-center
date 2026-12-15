/**
 * Full-document navigation, kept in its own module so components can be
 * tested without a real browser location (jsdom cannot navigate).
 *
 * Used after sign-in instead of router.replace(): a new document request
 * carries the fresh session cookies and drops the client router cache, which
 * may still hold a prefetched signed-out redirect to /login (issue 19).
 * `replace` keeps the login form out of the history stack.
 */
export function replaceDocument(path: string): void {
  window.location.replace(path);
}
