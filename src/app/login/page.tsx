import type { Metadata } from "next";
import { safeNextPath } from "@/lib/safeRedirect";
import { resolveBackend } from "@/server/config";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in — Career Center" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return <LoginForm mode="signin" next={safeNextPath(next)} devMode={resolveBackend() === "memory"} />;
}
