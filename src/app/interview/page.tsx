"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { InterviewAnswer, InterviewQuestion } from "@/lib/contracts";
import {
  cancelFollowUp,
  chooseAnswer,
  completeFollowUp,
  currentStep,
  INTERVIEW_LIMITS,
  proposalChangesNothing,
  startSession,
  type AnswerChoice,
  type InterviewSession,
} from "@/lib/interview";
import { STATUS_LABELS, type Profile, type SkillStatus } from "@/lib/profile";
import styles from "./page.module.css";

const MAX_CHARS = INTERVIEW_LIMITS.maxExampleChars;

const CHOICE_LABELS: Record<AnswerChoice, string> = {
  used: "I've used it",
  little: "I know a little / no example yet",
  none: "I don't have this skill",
};

type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

async function api<T>(url: string, method: "GET" | "POST", body?: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method,
      cache: "no-store",
      ...(method === "POST"
        ? { headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) }
        : {}),
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data: json.data as T };
    if (res.status === 401)
      return { ok: false, message: "Your session has expired. Please sign in again." };
    return {
      ok: false,
      message: json?.error?.message ?? "Something went wrong. Please try again.",
    };
  } catch {
    return { ok: false, message: "Could not reach the server. Please try again." };
  }
}

function ProposalSummary({
  answer,
  currentStatus,
}: {
  answer: InterviewAnswer;
  currentStatus?: SkillStatus;
}) {
  const unchanged =
    currentStatus !== undefined && proposalChangesNothing(currentStatus, answer.choice);
  return (
    <>
      <p className={styles.muted}>Your answer: {CHOICE_LABELS[answer.choice]}</p>
      {unchanged ? (
        <p>
          {answer.skillName} is already {STATUS_LABELS[currentStatus]}, so accepting changes
          nothing. Accept to keep your answer on record, or reject it.
        </p>
      ) : (
        answer.proposedStatus && <p>Status: {STATUS_LABELS[answer.proposedStatus]}</p>
      )}
      {answer.proposedEvidence && <p>Add evidence: {answer.proposedEvidence}</p>}
    </>
  );
}

function statusesOf(profile: Profile): Map<string, SkillStatus> {
  return new Map(profile.skills.map((s) => [s.id, s.status]));
}

export default function InterviewPage() {
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [pending, setPending] = useState<InterviewAnswer[]>([]);
  const [example, setExample] = useState("");
  const [exampleError, setExampleError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Current skill statuses, only to explain no-op proposals (INT-1); optional.
  const [statuses, setStatuses] = useState<Map<string, SkillStatus>>(new Map());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const profile = await api<Profile>("/api/profile", "GET");
      if (!cancelled && profile.ok) setStatuses(statusesOf(profile.data));
    })();
    (async () => {
      const [questions, answers] = await Promise.all([
        api<{ questions: InterviewQuestion[] }>("/api/interview/questions", "POST", {}),
        api<{ answers: InterviewAnswer[] }>("/api/interview/answers", "GET"),
      ]);
      if (cancelled) return;
      if (!questions.ok) return setError(questions.message);
      if (!answers.ok) return setError(answers.message);
      setPending(answers.data.answers);
      setSession(startSession(questions.data.questions));
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const step = session ? currentStep(session) : null;

  async function saveAnswer(choice: AnswerChoice, text: string): Promise<boolean> {
    if (!step) return false;
    setError(null);
    setNotice(null);
    setBusy(true);
    const result = await api<InterviewAnswer>("/api/interview/answers", "POST", {
      questionId: step.question.id,
      choice,
      ...(text ? { answer: text } : {}),
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return false;
    }
    setPending((current) => [...current, result.data]);
    return true;
  }

  async function onChoice(choice: AnswerChoice | "skip") {
    if (!session) return;
    setNotice(null);
    if (choice === "skip" || choice === "used") {
      // Skip is never sent to the server; "used" first asks for an example.
      setExample("");
      setExampleError(null);
      setSession(chooseAnswer(session, choice));
      return;
    }
    if (await saveAnswer(choice, "")) setSession((s) => (s ? chooseAnswer(s, choice) : s));
  }

  async function onExample(event: FormEvent) {
    event.preventDefault();
    const text = example.trim();
    if (text === "") {
      setExampleError("Describe one example of using this skill.");
      return;
    }
    if (text.length > MAX_CHARS) {
      setExampleError(`Your example must be at most ${MAX_CHARS} characters.`);
      return;
    }
    setExampleError(null);
    if (await saveAnswer("used", text)) {
      setExample("");
      setSession((s) => (s ? completeFollowUp(s) : s));
    }
  }

  async function onDecide(answer: InterviewAnswer, decision: "accepted" | "rejected") {
    setError(null);
    setNotice(null);
    setBusy(true);
    const result = await api<unknown>(
      `/api/interview/answers/${encodeURIComponent(answer.id)}/decision`,
      "POST",
      { decision },
    );
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setPending((current) => current.filter((a) => a.id !== answer.id));
    const profile = (result.data as { profile?: Profile } | null)?.profile;
    if (profile && Array.isArray(profile.skills)) setStatuses(statusesOf(profile));
    setNotice(
      decision === "accepted"
        ? `${answer.skillName} updated in your profile.`
        : `Proposal for ${answer.skillName} rejected. Your profile was not changed.`,
    );
  }

  const loaded = session !== null;
  const nothingToAsk = loaded && session.questions.length === 0 && pending.length === 0;

  return (
    <main className={styles.page}>
      <header>
        <h1>Career Interview</h1>
        <p className={styles.muted}>
          A few short questions about skills your profile does not show evidence for yet. Your
          answers become proposals: nothing in your profile changes until you accept one.
        </p>
      </header>

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className={styles.notice}>
          {notice} <Link href="/profile">Open your profile</Link>
        </p>
      )}

      {!loaded && !error && <p className={styles.muted}>Loading your questions…</p>}

      {nothingToAsk && (
        <section aria-labelledby="empty-heading" className={styles.empty}>
          <h2 id="empty-heading">Nothing to ask right now</h2>
          <p>
            The interview asks about skills marked Unknown, or Self-reported without evidence. Add
            skills on your <Link href="/profile">Career Profile</Link> or import them with{" "}
            <Link href="/resume-import">Resume Import</Link>, then come back.
          </p>
        </section>
      )}

      {loaded && step && (
        <section aria-label="Current question" className={styles.question}>
          <p className={styles.muted}>
            Question {session.index + 1} of {session.questions.length}
            {step.question.reason === "unknown"
              ? " · status unknown"
              : " · self-reported, no evidence yet"}
          </p>
          {step.kind === "question" ? (
            <>
              <h2>{step.question.prompt}</h2>
              <div className={styles.choices}>
                {(Object.keys(CHOICE_LABELS) as AnswerChoice[]).map((choice) => (
                  <button
                    key={choice}
                    type="button"
                    disabled={busy}
                    onClick={() => onChoice(choice)}
                  >
                    {CHOICE_LABELS[choice]}
                  </button>
                ))}
                <button type="button" disabled={busy} onClick={() => onChoice("skip")}>
                  Skip
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={onExample} className={styles.form} noValidate>
              <h2>{step.prompt}</h2>
              <label htmlFor="interview-example">Your example</label>
              <textarea
                id="interview-example"
                rows={5}
                value={example}
                onChange={(e) => setExample(e.target.value)}
                aria-describedby="interview-example-count"
                aria-invalid={exampleError ? true : undefined}
              />
              <p
                id="interview-example-count"
                className={example.length > MAX_CHARS ? styles.error : styles.muted}
              >
                {example.length.toLocaleString("en-US")} / {MAX_CHARS.toLocaleString("en-US")}{" "}
                characters
              </p>
              {exampleError && <p className={styles.error}>{exampleError}</p>}
              <div className={styles.choices}>
                <button type="submit" disabled={busy}>
                  Save example
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setExampleError(null);
                    setSession((s) => (s ? cancelFollowUp(s) : s));
                  }}
                >
                  Back to the question
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {loaded && !step && !nothingToAsk && (
        <p className={styles.muted}>No more questions right now. Review your answers below.</p>
      )}

      {pending.length > 0 && (
        <section aria-labelledby="pending-heading">
          <h2 id="pending-heading">Waiting for your decision</h2>
          <p className={styles.muted}>
            Accept a proposal to apply it to your profile, or reject it to leave your profile as it
            is.
          </p>
          <ul className={styles.proposals}>
            {pending.map((a) => (
              <li key={a.id} aria-label={`Proposal: ${a.skillName}`} className={styles.proposal}>
                <h3>{a.skillName}</h3>
                <ProposalSummary answer={a} currentStatus={statuses.get(a.skillId)} />
                <div className={styles.choices}>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDecide(a, "accepted")}
                    aria-label={`Accept ${a.skillName}`}
                  >
                    Accept
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onDecide(a, "rejected")}
                    aria-label={`Reject ${a.skillName}`}
                  >
                    Reject
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
