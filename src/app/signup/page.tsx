import type { Metadata } from "next";
import { safeNextPath } from "@/lib/safeRedirect";
import { resolveBackend } from "@/server/config";
import { LoginForm } from "../login/LoginForm";

export const metadata: Metadata = { title: "Create account — Career Center" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  return <LoginForm mode="signup" next={safeNextPath(next)} devMode={resolveBackend() === "memory"} />;
}
