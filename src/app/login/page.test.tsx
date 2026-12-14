import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));

import LoginPage from "./page";

async function renderLogin(query: Record<string, string>) {
  const ui = await LoginPage({
    searchParams: Promise.resolve(query),
  } as unknown as PageProps<"/login">);
  render(ui);
}

describe("Login page notices", () => {
  beforeEach(() => {
    vi.stubEnv("CAREER_CENTER_BACKEND", "memory");
  });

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
