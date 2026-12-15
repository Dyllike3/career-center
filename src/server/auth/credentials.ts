import type { ValidationResult } from "@/lib/profileInput";
import { isEmail, normalizeEmail } from "./devSession";

export const MIN_PASSWORD_LENGTH = 8;

export interface Credentials {
  email: string;
  password: string;
  mode: "signin" | "signup";
}

export function validateCredentials(raw: unknown): ValidationResult<Credentials> {
  const r = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  const fields: Record<string, string> = {};
  const email = typeof r.email === "string" ? normalizeEmail(r.email) : "";
  const password = typeof r.password === "string" ? r.password : "";
  if (!isEmail(email)) fields.email = "Enter a valid email address.";
  if (password.length < MIN_PASSWORD_LENGTH || password.length > 128) {
    fields.password = `Password must be ${MIN_PASSWORD_LENGTH}–128 characters.`;
  }
  if (r.mode !== "signin" && r.mode !== "signup") fields.mode = "Choose sign in or sign up.";
  if (Object.keys(fields).length > 0)
    return { ok: false, error: "Check the highlighted fields.", fields };
  return { ok: true, value: { email, password, mode: r.mode as Credentials["mode"] } };
}
