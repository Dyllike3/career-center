import type { Metadata } from "next";
import { postLoginPath } from "@/lib/safeRedirect";
import { resolveBackend } from "@/server/config";
import { LoginForm } from "../login/LoginForm";
import { redirectIfSignedIn } from "../login/redirectIfSignedIn";

export const metadata: Metadata = { title: "Create account — Career Center" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const next = postLoginPath((await searchParams).next);
  await redirectIfSignedIn(next);
  return <LoginForm mode="signup" next={next} devMode={resolveBackend() === "memory"} />;
}
