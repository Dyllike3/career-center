import type { Metadata } from "next";
import { postLoginPath } from "@/lib/safeRedirect";
import { resolveBackend } from "@/server/config";
import { LoginForm } from "./LoginForm";
import { redirectIfSignedIn } from "./redirectIfSignedIn";

export const metadata: Metadata = { title: "Sign in — Career Center" };

// Fixed texts only: the query value selects a notice but is never shown.
const NOTICES: Record<string, string> = {
  confirm:
    "That confirmation link is invalid or has expired. Try signing in, or sign up again to get a new link.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const query = await searchParams;
  const next = postLoginPath(query.next);
  await redirectIfSignedIn(next);
  const { error } = query;
  const notice =
    typeof error === "string" && Object.hasOwn(NOTICES, error) ? NOTICES[error] : undefined;
  return (
    <LoginForm mode="signin" next={next} devMode={resolveBackend() === "memory"} notice={notice} />
  );
}
