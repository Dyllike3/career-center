import Link from "next/link";
import styles from "./page.module.css";

const modules = [
  {
    name: "Career Profile",
    href: "/profile",
    summary:
      "Record skills and the evidence behind them, distinguishing demonstrated, self-reported, gap, and unknown.",
  },
  {
    name: "Experience & Projects",
    href: "/experience",
    summary: "Record where you worked and what you built, and link projects to the skills they show.",
  },
  {
    name: "Resume Import",
    href: "/resume-import",
    summary:
      "Paste your resume; review AI-suggested skills and choose which to add. Nothing is saved without your confirmation.",
  },
  {
    name: "Career Interview",
    href: "/interview",
    summary:
      "Answer short questions about skills your profile cannot show yet. Answers become proposals you accept or reject.",
  },
  {
    name: "Gap Analysis",
    href: "/gap-analysis",
    summary:
      "Compare a target role's requirements against your profile and surface what still needs clarification.",
  },
];

export default function Home() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>Career Center</h1>
        <p className={styles.tagline}>
          Evidence-based career planning: understand where you stand and what to
          work on next.
        </p>
      </header>

      <main>
        <ul className={styles.modules} aria-label="Modules">
          {modules.map((m) => (
            <li key={m.name} className={styles.module}>
              <h2>
                <Link href={m.href}>{m.name}</Link>
              </h2>
              <p>{m.summary}</p>
            </li>
          ))}
        </ul>
      </main>

      <p className={styles.principle}>
        Missing evidence does not imply missing ability.
      </p>
    </div>
  );
}
