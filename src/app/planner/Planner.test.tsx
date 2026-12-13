import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { Planner } from "./Planner";
const id = "aaaaaaaa-0000-4000-8000-000000000001",
  task = "bbbbbbbb-0000-4000-8000-000000000001";
const rec = {
  id,
  kind: "add-evidence",
  title: "Clarify SQL",
  rationale: "Unknown",
  skillNames: ["SQL"],
  estimatedHours: 2,
};
const plan = {
  id,
  hoursPerWeek: 5,
  weeks: 4,
  createdAt: "2026-12-13T00:00:00Z",
  items: [
    { id: task, title: "Clarify SQL", estimatedHours: 2, status: "todo", dueDate: "2026-12-20" },
  ],
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("creates selected work and updates task status", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url === "/api/recommendations") return Response.json({ data: [rec] });
      if (url === "/api/jobs") return Response.json({ data: [] });
      if (init?.method === "POST")
        return Response.json({
          data: url.includes("/items")
            ? { ...plan, items: [{ ...plan.items[0], status: "done" }] }
            : plan,
        });
      return Response.json({ data: [] });
    }),
  );
  render(<Planner />);
  const user = userEvent.setup();
  await user.click(await screen.findByRole("checkbox", { name: /Clarify SQL/ }));
  await user.click(screen.getByRole("button", { name: "Create plan" }));
  expect(await screen.findByText("Plan created.")).toBeInTheDocument();
  await user.selectOptions(screen.getByLabelText("Task status: Clarify SQL"), "done");
  expect(await screen.findByText("Task updated.")).toBeInTheDocument();
  expect(screen.getByText("1 of 1 tasks done")).toBeInTheDocument();
});
it("retains selected inputs on capacity failure", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) =>
      init?.method === "POST"
        ? Response.json(
            { error: { code: "validation_failed", message: "Selected work exceeds capacity." } },
            { status: 400 },
          )
        : Response.json({ data: url === "/api/recommendations" ? [rec] : [] }),
    ),
  );
  render(<Planner />);
  const user = userEvent.setup();
  const check = await screen.findByRole("checkbox", { name: /Clarify SQL/ });
  await user.click(check);
  await user.click(screen.getByRole("button", { name: "Create plan" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("exceeds capacity");
  expect(check).toBeChecked();
});
it("shows recoverable load failures", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({}, { status: 500 })),
  );
  render(<Planner />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Could not load planner");
});
