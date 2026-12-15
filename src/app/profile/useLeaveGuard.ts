"use client";

import { useEffect } from "react";

interface LeaveGuard {
  /** Ask the browser to confirm reloads, tab closes and links to other sites. */
  unload: boolean;
  /**
   * Confirmation text for links within this site, or null to let them through.
   * Next.js follows those links without unloading the page, so `beforeunload`
   * never fires for them and the page's unsaved state would be dropped silently.
   */
  navigate: string | null;
}

function isPlainInternalClick(event: MouseEvent): boolean {
  if (event.defaultPrevented || event.button !== 0) return false;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement)) return false;
  if ((anchor.target && anchor.target !== "_self") || anchor.hasAttribute("download")) return false;
  let url: URL;
  try {
    url = new URL(anchor.href, window.location.href);
  } catch {
    // The browser cannot follow an unparseable address either.
    return false;
  }
  // Other sites unload the page, so the `unload` prompt covers them.
  if (url.origin !== window.location.origin) return false;
  // A link to this same page (with or without a fragment) keeps the page and
  // its drafts mounted, so there is nothing to lose.
  return url.pathname !== window.location.pathname || url.search !== window.location.search;
}

/**
 * Asks before the user leaves a page with work that would be lost. Covers
 * reloads, tab closes and every same-site link on the page (including the main
 * navigation). Not covered: the browser's Back and Forward buttons, and
 * navigation started from code, such as Sign out's `router.replace`.
 */
export function useLeaveGuard({ unload, navigate }: LeaveGuard): void {
  useEffect(() => {
    if (!unload) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Older browsers need returnValue set to show the prompt.
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unload]);

  useEffect(() => {
    if (navigate === null) return;
    const message = navigate;
    // Capture phase on the document runs before Next.js's link handler, which
    // skips navigation when the click is already default-prevented.
    const onClick = (event: MouseEvent) => {
      if (isPlainInternalClick(event) && !window.confirm(message)) event.preventDefault();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [navigate]);
}
