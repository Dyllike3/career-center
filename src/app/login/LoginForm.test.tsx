import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

import { LoginForm } from "./LoginForm";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

afterEach(() => vi.unstubAllGlobals());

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
