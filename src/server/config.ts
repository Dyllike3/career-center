/** Chooses backend implementations from environment variables. */
export type Backend = "supabase" | "memory";

type Env = Record<string, string | undefined>;

/**
 * Test backends (memory store, fake LLM) must never serve real users. In a
 * production runtime they are refused unless explicitly allowed for a local
 * production-build test run.
 */
export function assertTestBackendAllowed(what: string, env: Env = process.env): void {
  // On Vercel (any environment) test backends are never allowed, whatever the flags say.
  if (env.VERCEL || env.VERCEL_ENV) {
    throw new Error(`${what} is for local development and tests only and is refused on Vercel.`);
  }
  if (env.NODE_ENV === "production" && env.CAREER_CENTER_ALLOW_TEST_BACKENDS !== "1") {
    throw new Error(
      `${what} is for development and tests only and is refused in production. Configure the real service.`,
    );
  }
}

export function resolveBackend(env: Env = process.env): Backend {
  const explicit = env.CAREER_CENTER_BACKEND;
  if (
    explicit !== undefined &&
    explicit !== "" &&
    explicit !== "memory" &&
    explicit !== "supabase"
  ) {
    throw new Error(`Unknown CAREER_CENTER_BACKEND "${explicit}" (use "supabase" or "memory").`);
  }
  const backend: Backend =
    explicit === "memory" || explicit === "supabase"
      ? explicit
      : env.NEXT_PUBLIC_SUPABASE_URL
        ? "supabase"
        : "memory";
  if (backend === "memory") assertTestBackendAllowed("The memory backend", env);
  return backend;
}

export function supabaseEnv(env: Env = process.env): { url: string; publishableKey: string } {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) {
    throw new Error(
      "Supabase is selected but NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are not set.",
    );
  }
  return { url, publishableKey };
}
