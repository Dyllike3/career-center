import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { Portfolio } from "./Portfolio";
const id = "aaaaaaaa-0000-4000-8000-000000000001";
const proposal = {
  id,
  kind: "add-evidence",
  title: "Clarify SQL",
  rationale: "Not a confirmed gap",
  skillNames: ["SQL"],
  estimatedHours: 2,
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("requires explicit checkbox confirmation before saving", async () => {
  const saved: unknown[] = [];
  const fetcher = vi.fn(async (url: string, init?: RequestInit) => {
    if (url === "/api/jobs") return Response.json({ data: [{ id, title: "Demo" }] });
    if (init?.method === "POST") {
      saved.push(JSON.parse(String(init.body)));
      return Response.json({ data: [proposal] });
    }
    return Response.json({ data: url.includes("?") ? [proposal] : [] });
  });
  vi.stubGlobal("fetch", fetcher);
  render(<Portfolio />);
  const user = userEvent.setup();
  await user.selectOptions(await screen.findByLabelText("Target job"), id);
  await user.click(screen.getByRole("button", { name: "Generate suggestions" }));
  const checkbox = await screen.findByRole("checkbox", { name: "Clarify SQL" });
  expect(checkbox).not.toBeChecked();
  expect(screen.getByRole("button", { name: "Save selected recommendations" })).toBeDisabled();
  expect(saved).toEqual([]);
  await user.click(checkbox);
  await user.click(screen.getByRole("button", { name: "Save selected recommendations" }));
  expect(await screen.findByText("Selected recommendations saved.")).toBeInTheDocument();
  expect(saved).toEqual([{ targetJobId: id, proposalIds: [id] }]);
  expect(
    within(screen.getByRole("list", { name: "Saved recommendations" })).getByText("Clarify SQL"),
  ).toBeInTheDocument();
});
it("shows recoverable load errors", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({}, { status: 500 })),
  );
  render(<Portfolio />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load portfolio data");
  expect(screen.getByRole("button", { name: "Retry loading" })).toBeEnabled();
});
