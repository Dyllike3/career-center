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

import SignupPage from "./page";

async function renderSignup(query: Record<string, string>) {
  const ui = await SignupPage({
    searchParams: Promise.resolve(query),
  } as unknown as PageProps<"/signup">);
  render(ui);
}

const ALEX = { id: "u1", email: "alex.rivera@example.com" };

describe("Signup page for a signed-in visitor (issue 19)", () => {
  beforeEach(() => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
    auth.getCurrentUser.mockReset();
    navigation.redirect.mockClear();
  });

  it("redirects to /profile by default", async () => {
    auth.getCurrentUser.mockResolvedValue(ALEX);
    await expect(renderSignup({})).rejects.toThrow("NEXT_REDIRECT /profile");
  });

  it("redirects to a valid protected return destination", async () => {
    auth.getCurrentUser.mockResolvedValue(ALEX);
    await expect(renderSignup({ next: "/applications" })).rejects.toThrow(
      "NEXT_REDIRECT /applications",
    );
  });

  it("never redirects off-site or back to an auth page", async () => {
    auth.getCurrentUser.mockResolvedValue(ALEX);
    await expect(renderSignup({ next: "https://evil.example" })).rejects.toThrow(
      "NEXT_REDIRECT /profile",
    );
    await expect(renderSignup({ next: "/login" })).rejects.toThrow("NEXT_REDIRECT /profile");
  });

  it("shows the form to a signed-out visitor", async () => {
    auth.getCurrentUser.mockResolvedValue(null);
    await renderSignup({ next: "/jobs" });
    expect(screen.getByRole("heading", { name: "Create account" })).toBeInTheDocument();
    expect(navigation.redirect).not.toHaveBeenCalled();
  });
});
