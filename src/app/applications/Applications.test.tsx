import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { Applications } from "./Applications";
const id = "aaaaaaaa-0000-4000-8000-000000000001",
  record = {
    id,
    company: "Example",
    role: "Dev",
    stage: "saved",
    updatedAt: "2026-12-13T00:00:00Z",
  };
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("adds, edits and filters applications", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init) {
        const body = JSON.parse(String(init.body));
        return Response.json({
          data: {
            ...record,
            ...body,
            appliedOn: body.appliedOn || undefined,
            targetJobId: body.targetJobId || undefined,
          },
        });
      }
      return Response.json({ data: url === "/api/jobs" ? [] : [] });
    }),
  );
  render(<Applications />);
  const user = userEvent.setup();
  await screen.findByText("No applications yet.");
  await user.type(screen.getByLabelText("Company"), "Example");
  await user.type(screen.getByLabelText("Role"), "Dev");
  await user.click(screen.getByRole("button", { name: "Add application" }));
  expect(await screen.findByText("Application saved.")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Edit Example: Dev" }));
  await user.selectOptions(screen.getByLabelText("Application stage"), "offer");
  await user.click(
    screen.getByRole("button", { name: "Save application changes" }),
  );
  expect(await screen.findByText("Stage: offer")).toBeInTheDocument();
  await user.selectOptions(
    screen.getByLabelText("Filter by stage"),
    "rejected",
  );
  expect(
    await screen.findByText("No applications match this stage."),
  ).toBeInTheDocument();
  expect(
    within(screen.getByRole("list", { name: "Applications" })).queryByRole(
      "listitem",
    ),
  ).not.toBeInTheDocument();
});
it("retains entered data when save fails", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init?: RequestInit) =>
      init ? Response.json({}, { status: 500 }) : Response.json({ data: [] }),
    ),
  );
  render(<Applications />);
  await screen.findByText("No applications yet.");
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Company"), "Keep");
  await user.type(screen.getByLabelText("Role"), "Dev");
  await user.click(screen.getByRole("button", { name: "Add application" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "input is retained",
  );
  expect(screen.getByLabelText("Company")).toHaveValue("Keep");
});
it("shows recoverable load failures", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({}, { status: 500 })),
  );
  render(<Applications />);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not load applications",
  );
  expect(screen.queryByText("No applications yet.")).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Add application" }),
  ).toBeDisabled();
});

it("disables mutations during a delayed retry and loads before enabling", async () => {
  let retry = false;
  let release!: (r: Response) => void;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === "/api/jobs") return Response.json({ data: [] });
      if (!retry) return Response.json({}, { status: 500 });
      return new Promise<Response>((r) => {
        release = r;
      });
    }),
  );
  render(<Applications />);
  await screen.findByRole("alert");
  retry = true;
  await userEvent
    .setup()
    .click(screen.getByRole("button", { name: "Retry loading" }));
  expect(
    screen.getByRole("button", { name: "Add application" }),
  ).toBeDisabled();
  expect(screen.getByRole("button", { name: "Retry loading" })).toBeDisabled();
  release(Response.json({ data: [record] }));
  expect(await screen.findByText("Dev at Example")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Add application" })).toBeEnabled();
});
