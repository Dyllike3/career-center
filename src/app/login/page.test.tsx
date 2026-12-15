import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ getCurrentUser: vi.fn() }));
vi.mock("@/server/auth", () => auth);

const navigation = vi.hoisted(() => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT ${url}`);
  }),
}));
vi.mock("next/navigation", () => navigation);

import LoginPage from "./page";

async function renderLogin(query: Record<string, string>) {
  const ui = await LoginPage({
    searchParams: Promise.resolve(query),
  } as unknown as PageProps<"/login">);
  render(ui);
}

const ALEX = { id: "u1", email: "alex.rivera@example.com" };

beforeEach(() => {
  vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
  auth.getCurrentUser.mockReset();
  auth.getCurrentUser.mockResolvedValue(null);
  navigation.redirect.mockClear();
});

describe("Login page notices", () => {
  it("explains a failed email confirmation with fixed text", async () => {
    await renderLogin({ error: "confirm" });
    expect(screen.getByRole("alert")).toHaveTextContent(
      /confirmation link is invalid or has expired/i,
    );
  });

  it("shows no notice for other or missing error values (query text is never echoed)", async () => {
    await renderLogin({ error: "<b>hacked</b>" });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText(/hacked/)).not.toBeInTheDocument();
  });
});

describe("Login page for a signed-in visitor (issue 19)", () => {
  it("redirects to /profile by default", async () => {
    auth.getCurrentUser.mockResolvedValue(ALEX);
    await expect(renderLogin({})).rejects.toThrow("NEXT_REDIRECT /profile");
  });

  it("redirects to a valid protected return destination", async () => {
    auth.getCurrentUser.mockResolvedValue(ALEX);
    await expect(renderLogin({ next: "/jobs?tab=saved" })).rejects.toThrow(
      "NEXT_REDIRECT /jobs?tab=saved",
    );
  });

  it.each(["//evil.example", "https://evil.example", "/login", "/signup?next=%2Fjobs"])(
    "falls back to /profile for next=%j (open redirect, redirect loop)",
    async (next) => {
      auth.getCurrentUser.mockResolvedValue(ALEX);
      await expect(renderLogin({ next })).rejects.toThrow("NEXT_REDIRECT /profile");
    },
  );

  it("shows the form when nobody is signed in", async () => {
    await renderLogin({ next: "/jobs" });
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(navigation.redirect).not.toHaveBeenCalled();
  });

  it("shows the form when the session cannot be resolved (backend error)", async () => {
    auth.getCurrentUser.mockRejectedValue(new Error("supabase unreachable"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await renderLogin({});
    expect(screen.getByRole("heading", { name: "Sign in" })).toBeInTheDocument();
    expect(navigation.redirect).not.toHaveBeenCalled();
    log.mockRestore();
  });
});
