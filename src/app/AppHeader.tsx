import Link from "next/link";
import { getCurrentUser } from "@/server/auth";
import { SignOutButton } from "./SignOutButton";
import styles from "./AppHeader.module.css";

/** Feature areas that exist today. Partner B adds theirs as they land. */
export const NAV_LINKS = [
  { href: "/profile", label: "Profile" },
  { href: "/experience", label: "Experience & Projects" },
  { href: "/resume-import", label: "Resume Import" },
  { href: "/jobs", label: "Job Center" },
  { href: "/interview", label: "Interview" },
  { href: "/gap-analysis", label: "Gap Analysis" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/planner", label: "Planner" },
  { href: "/applications", label: "Applications" },
] as const;

export async function AppHeader() {
  let email: string | null = null;
  let signedIn = false;
  try {
    const user = await getCurrentUser();
    signedIn = user !== null;
    email = user?.email ?? null;
  } catch (error) {
    // A misconfigured backend must not take down every page; log and render signed out.
    console.error(
      "[header] could not resolve user:",
      error instanceof Error ? error.message : error,
    );
  }

  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        Career Center
      </Link>
      {signedIn && (
        <nav aria-label="Main">
          <ul className={styles.nav}>
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <div className={styles.account}>
        {signedIn ? (
          <>
            {email && <span className={styles.email}>{email}</span>}
            <SignOutButton />
          </>
        ) : (
          <Link href="/login">Sign in</Link>
        )}
      </div>
    </header>
  );
}
