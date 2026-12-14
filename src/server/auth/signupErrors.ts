/**
 * Map a Supabase Auth signup error code to what the user sees (AUTH-1).
 *
 * Only problems that do not depend on whether an account exists get a
 * specific message. An already-registered address is answered exactly like a
 * new signup ("check your email"), so the form cannot be used to discover
 * accounts. The provider's own error text is never shown.
 */
export type SignupFailure =
  | { kind: "pretend-confirmation" }
  | { kind: "field"; field: "email" | "password"; message: string }
  // `code` stays "unauthorized" (the existing signup failure code) so the shared
  // ApiErrorCode contract is unchanged; the status and message carry the reason.
  | { kind: "error"; status: 429 | 503 | 401; message: string };

export const GENERIC_SIGNUP_FAILURE = "Could not sign up with those details.";

export function signupFailure(code: unknown): SignupFailure {
  switch (code) {
    case "user_already_exists":
    case "email_exists":
      return { kind: "pretend-confirmation" };
    case "weak_password":
      return {
        kind: "field",
        field: "password",
        message: "This password is too weak or too common. Choose a longer, less common password.",
      };
    case "email_address_invalid":
      return {
        kind: "field",
        field: "email",
        message: "This email address cannot be used. Check it, or use a different address.",
      };
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return {
        kind: "error",
        status: 429,
        message: "Too many sign-up attempts right now. Wait a few minutes, then try again.",
      };
    case "email_address_not_authorized":
      return {
        kind: "error",
        status: 503,
        message: "We could not send a confirmation email to this address. Please try again later.",
      };
    case "signup_disabled":
    case "email_provider_disabled":
      return {
        kind: "error",
        status: 503,
        message: "New accounts cannot be created right now. Please try again later.",
      };
    default:
      return { kind: "error", status: 401, message: GENERIC_SIGNUP_FAILURE };
  }
}
