/** Chooses backend implementations from environment variables. */
export type Backend = "supabase" | "memory";

type Env = Record<string, string | undefined>;

export function resolveBackend(env: Env = process.env): Backend {
  void env;
  throw new Error("not implemented");
}
