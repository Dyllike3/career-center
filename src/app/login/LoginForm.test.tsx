import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

// Issue 19: a successful sign-in must load the destination as a new document.
const nav = vi.hoisted(() => ({ replaceDocument: vi.fn() }));
vi.mock("./browserNavigation", () => nav);

import { LoginForm } from "./LoginForm";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

const signedIn = () =>
  json(200, {
    data: { user: { id: "u1", email: "alex.rivera@example.com" }, needsConfirmation: false },
  });

beforeEach(() => {
  router.replace.mockReset();
  router.refresh.mockReset();
  router.push.mockReset();
  nav.replaceDocument.mockReset();
});

afterEach(() => vi.unstubAllGlobals());

async function submitForm(mode: "signin" | "signup", next: string, response: () => Response) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => response()),
  );
  const user = userEvent.setup();
  render(<LoginForm mode={mode} next={next} devMode={false} />);
  await user.type(screen.getByLabelText("Email"), "alex.rivera@example.com");
  await user.type(screen.getByLabelText("Password"), "example-pass-123");
  await user.click(
    screen.getByRole("button", { name: mode === "signin" ? "Sign in" : "Create account" }),
  );
}

describe("LoginForm landmarks", () => {
  it("is the page's main landmark on /login and /signup (A11Y-3)", () => {
    render(<LoginForm mode="signup" next="/profile" devMode={false} />);
    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("heading", { level: 1 }),
    );
  });
});

describe("LoginForm notice", () => {
  it("shows the page's notice until the first submit, then never again (review L1)", async () => {
    const responses = [
      json(401, { error: { code: "unauthorized", message: "Email or password is incorrect." } }),
      json(200, {
        data: { user: { id: "u1", email: "alex.rivera@example.com" }, needsConfirmation: true },
      }),
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => responses.shift()!),
    );
    const user = userEvent.setup();
    render(
      <LoginForm
        mode="signin"
        next="/profile"
        devMode={false}
        notice="That confirmation link is invalid or has expired."
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(/confirmation link/);

    await user.type(screen.getByLabelText("Email"), "alex.rivera@example.com");
    await user.type(screen.getByLabelText("Password"), "example-pass-123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");

    await user.click(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(screen.getByText(/check your email/i)).toBeInTheDocument());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("LoginForm redirect after sign-in (issue 19)", () => {
  it("loads /profile as a new document by default, not via the client router cache", async () => {
    await submitForm("signin", "/profile", signedIn);
    await waitFor(() => expect(nav.replaceDocument).toHaveBeenCalledWith("/profile"));
    expect(nav.replaceDocument).toHaveBeenCalledTimes(1);
    // The client-side replace + refresh pair is what left the user on the form.
    expect(router.replace).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("returns to the protected page the user asked for", async () => {
    await submitForm("signin", "/gap-analysis?job=j1", signedIn);
    await waitFor(() => expect(nav.replaceDocument).toHaveBeenCalledWith("/gap-analysis?job=j1"));
  });

  it("re-checks the destination itself, so an unsafe next can never leave the site", async () => {
    await submitForm("signin", "//evil.example", signedIn);
    await waitFor(() => expect(nav.replaceDocument).toHaveBeenCalledWith("/profile"));
  });

  it("keeps the button disabled while the new page loads (no double submit)", async () => {
    await submitForm("signin", "/profile", signedIn);
    await waitFor(() => expect(nav.replaceDocument).toHaveBeenCalled());
    expect(screen.getByRole("button", { name: /please wait/i })).toBeDisabled();
  });

  it("a signup that signs in immediately also redirects", async () => {
    await submitForm("signup", "/jobs", signedIn);
    await waitFor(() => expect(nav.replaceDocument).toHaveBeenCalledWith("/jobs"));
  });

  it("a failed sign-in shows the error and does not redirect", async () => {
    await submitForm("signin", "/profile", () =>
      json(401, { error: { code: "unauthorized", message: "Email or password is incorrect." } }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect.");
    expect(nav.replaceDocument).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("an unconfirmed signup asks for the email and does not redirect", async () => {
    await submitForm("signup", "/profile", () =>
      json(200, {
        data: { user: { id: "u1", email: "alex.rivera@example.com" }, needsConfirmation: true },
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/check your email/i);
    expect(nav.replaceDocument).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Create account" })).toBeEnabled();
  });

  it("a network failure shows an error and does not redirect", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("network");
      }),
    );
    const user = userEvent.setup();
    render(<LoginForm mode="signin" next="/profile" devMode={false} />);
    await user.type(screen.getByLabelText("Email"), "alex.rivera@example.com");
    await user.type(screen.getByLabelText("Password"), "example-pass-123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not reach the server/i);
    expect(nav.replaceDocument).not.toHaveBeenCalled();
  });
});
