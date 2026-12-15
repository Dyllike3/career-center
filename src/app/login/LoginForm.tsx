"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { postLoginPath } from "@/lib/safeRedirect";
import { replaceDocument } from "./browserNavigation";
import styles from "./login.module.css";

interface Props {
  mode: "signin" | "signup";
  next: string;
  devMode: boolean;
  /** Fixed notice chosen by the page (e.g. a failed email confirmation). */
  notice?: string;
}

export function LoginForm({ mode, next, devMode, notice }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The page's notice is shown until the first submit (review L1).
  const [showNotice, setShowNotice] = useState(Boolean(notice));
  const title = mode === "signin" ? "Sign in" : "Create account";

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setShowNotice(false);
    setError(null);
    setFields({});
    setMessage(null);
    let leaving = false;
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, mode }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(body?.error?.message ?? "Something went wrong. Please try again.");
        setFields(body?.error?.fields ?? {});
        return;
      }
      if (body?.data?.needsConfirmation) {
        setMessage("Check your email to confirm your account, then sign in.");
        return;
      }
      // A new document, not router.replace(): the client router cache may hold
      // a prefetched signed-out redirect back to /login (issue 19).
      leaving = true;
      replaceDocument(postLoginPath(next));
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      // Stay disabled while the next page loads, so the form cannot be resubmitted.
      if (!leaving) setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <h1>{title}</h1>
      {devMode && (
        <p className={styles.dev}>
          Development mode: no real accounts. Any email and a password of 8+ characters signs you
          in; data is kept in server memory only.
        </p>
      )}
      <form onSubmit={submit} noValidate className={styles.form}>
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={fields.email ? true : undefined}
          aria-describedby={fields.email ? "email-error" : undefined}
        />
        {fields.email && (
          <span id="email-error" className={styles.fieldError}>
            {fields.email}
          </span>
        )}
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          aria-invalid={fields.password ? true : undefined}
          aria-describedby={fields.password ? "password-error" : undefined}
        />
        {fields.password && (
          <span id="password-error" className={styles.fieldError}>
            {fields.password}
          </span>
        )}
        {(error ?? (showNotice ? notice : null)) && (
          <p role="alert" className={styles.error}>
            {error ?? notice}
          </p>
        )}
        {message && <p role="status">{message}</p>}
        <button type="submit" disabled={busy}>
          {busy ? "Please wait…" : title}
        </button>
      </form>
      <p>
        {mode === "signin" ? (
          <>
            New here?{" "}
            <Link href={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link href={`/login?next=${encodeURIComponent(next)}`}>Sign in</Link>
          </>
        )}
      </p>
    </main>
  );
}
