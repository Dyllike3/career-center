import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TargetJob } from "@/lib/contracts";
import { installJobsApi } from "@/test/jobsApi";
import JobsPage from "./page";

const job = (n: number, extra: Partial<TargetJob> = {}): TargetJob => ({
  id: `00000000-0000-4000-8000-${String(900 + n).padStart(12, "0")}`,
  title: `Job ${n}`,
  requirements: [],
  createdAt: `2026-12-13T10:00:0${n}.000Z`,
  ...extra,
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function fillAndAdd(
  user: ReturnType<typeof userEvent.setup>,
  fields: Record<string, string>,
) {
  for (const [label, value] of Object.entries(fields)) {
    await user.type(screen.getByLabelText(label), value);
  }
  await user.click(screen.getByRole("button", { name: "Add job" }));
}

describe("Job Center page", () => {
  it("shows a heading and an empty state, and the add form is usable once loaded", async () => {
    installJobsApi([]);
    render(<JobsPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Job Center" })).toBeInTheDocument();
    expect(await screen.findByText("No target jobs yet.")).toBeInTheDocument();
    expect(screen.getByLabelText("Job title")).toBeEnabled();
  });

  it("lists saved jobs with company and link", async () => {
    installJobsApi([job(1, { company: "Example Corp", url: "https://example.com/j1" })]);
    render(<JobsPage />);
    const item = await screen.findByRole("listitem", { name: "Job 1" });
    expect(within(item).getByText("Example Corp")).toBeInTheDocument();
    expect(within(item).getByRole("link", { name: /posting/i })).toHaveAttribute(
      "href",
      "https://example.com/j1",
    );
  });

  it("adds a job through the server and clears the form", async () => {
    const api = installJobsApi([]);
    const user = userEvent.setup();
    render(<JobsPage />);
    await screen.findByText("No target jobs yet.");
    await fillAndAdd(user, {
      "Job title": "Backend Engineer",
      Company: "Example Corp",
    });

    expect(await screen.findByRole("listitem", { name: "Backend Engineer" })).toBeInTheDocument();
    expect(api.stored()).toHaveLength(1);
    expect(screen.getByLabelText("Job title")).toHaveValue("");
  });

  it("shows the server's field errors and keeps what the user typed", async () => {
    installJobsApi([]);
    const user = userEvent.setup();
    render(<JobsPage />);
    await screen.findByText("No target jobs yet.");
    await fillAndAdd(user, {
      "Job title": "Analyst",
      "Job URL": "javascript:alert(1)",
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(/url/i);
    expect(screen.getByLabelText("Job title")).toHaveValue("Analyst");
    expect(screen.getByLabelText("Job URL")).toHaveValue("javascript:alert(1)");
    expect(screen.queryByRole("listitem", { name: "Analyst" })).not.toBeInTheDocument();
  });

  it("keeps the input and shows an error when saving fails", async () => {
    const api = installJobsApi([]);
    const user = userEvent.setup();
    render(<JobsPage />);
    await screen.findByText("No target jobs yet.");
    api.failNext();
    await fillAndAdd(user, { "Job title": "Designer" });

    expect(await screen.findByRole("alert")).toHaveTextContent(/not saved/i);
    expect(screen.getByLabelText("Job title")).toHaveValue("Designer");
  });

  it("edits a job using the same form, then returns to add mode", async () => {
    const api = installJobsApi([job(1, { company: "Old Co" })]);
    const user = userEvent.setup();
    render(<JobsPage />);
    const item = await screen.findByRole("listitem", { name: "Job 1" });
    await user.click(within(item).getByRole("button", { name: "Edit" }));

    expect(screen.getByRole("heading", { level: 2, name: "Edit job" })).toBeInTheDocument();
    expect(screen.getByLabelText("Job title")).toHaveValue("Job 1");
    await user.clear(screen.getByLabelText("Job title"));
    await user.type(screen.getByLabelText("Job title"), "Renamed job");
    await user.clear(screen.getByLabelText("Company"));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("listitem", { name: "Renamed job" })).toBeInTheDocument();
    expect(api.stored()[0]).toMatchObject({ title: "Renamed job" });
    expect("company" in api.stored()[0]).toBe(false);
    expect(screen.getByRole("heading", { level: 2, name: "Add a job" })).toBeInTheDocument();
  });

  it("asks for confirmation before deleting, and Cancel deletes nothing", async () => {
    const api = installJobsApi([job(1)]);
    const user = userEvent.setup();
    render(<JobsPage />);
    const item = await screen.findByRole("listitem", { name: "Job 1" });

    await user.click(within(item).getByRole("button", { name: "Delete" }));
    await user.click(within(item).getByRole("button", { name: "Cancel" }));
    expect(api.stored()).toHaveLength(1);

    await user.click(within(item).getByRole("button", { name: "Delete" }));
    expect(within(item).getByText("Delete this job?")).toBeInTheDocument();
    await user.click(within(item).getByRole("button", { name: "Confirm delete" }));
    await waitFor(() => expect(api.stored()).toHaveLength(0));
    expect(await screen.findByText("No target jobs yet.")).toBeInTheDocument();
  });

  it("shows an error when the list cannot be loaded and does not offer the add form as ready", async () => {
    installJobsApi([], { failLoad: true });
    render(<JobsPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not load/i);
    expect(screen.getByLabelText("Job title")).toBeDisabled();
  });

  it("renders a job description as plain text (never as markup)", async () => {
    installJobsApi([
      job(1, {
        description: "<script>window.__pwned = true</script> Required: Go",
      }),
    ]);
    const user = userEvent.setup();
    const { container } = render(<JobsPage />);
    const item = await screen.findByRole("listitem", { name: "Job 1" });
    await user.click(within(item).getByText("Show description"));
    expect(within(item).getByText(/<script>window.__pwned = true<\/script>/)).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
    expect((window as unknown as { __pwned?: boolean }).__pwned).toBeUndefined();
  });
});

describe("Job Center page: failure and race handling (independent review findings)", () => {
  it("sends only one DELETE when Confirm delete is double-clicked", async () => {
    const api = installJobsApi([job(1)]);
    const user = userEvent.setup();
    render(<JobsPage />);
    const item = await screen.findByRole("listitem", { name: "Job 1" });
    await user.click(within(item).getByRole("button", { name: "Delete" }));
    const release = api.holdNext(); // the first DELETE stays in flight
    const confirm = within(item).getByRole("button", {
      name: "Confirm delete",
    });
    await user.click(confirm);
    await user.click(confirm); // second click while the first request is pending
    release();
    await waitFor(() => expect(api.stored()).toHaveLength(0));
    expect(api.requests().filter((r) => r.startsWith("DELETE"))).toHaveLength(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("treats 'already deleted elsewhere' as a successful delete, with no error", async () => {
    const api = installJobsApi([job(1)]);
    const user = userEvent.setup();
    render(<JobsPage />);
    const item = await screen.findByRole("listitem", { name: "Job 1" });
    api.removeOnServer(job(1).id);
    await user.click(within(item).getByRole("button", { name: "Delete" }));
    await user.click(within(item).getByRole("button", { name: "Confirm delete" }));
    expect(await screen.findByText("No target jobs yet.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows an error and keeps the job when a delete fails", async () => {
    const api = installJobsApi([job(1)]);
    const user = userEvent.setup();
    render(<JobsPage />);
    const item = await screen.findByRole("listitem", { name: "Job 1" });
    await user.click(within(item).getByRole("button", { name: "Delete" }));
    api.failNext();
    await user.click(within(item).getByRole("button", { name: "Confirm delete" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/not deleted/i);
    expect(api.stored()).toHaveLength(1);
    expect(screen.getByRole("listitem", { name: "Job 1" })).toBeInTheDocument();
  });

  it("leaves edit mode and drops the stale row when the job was deleted in another tab", async () => {
    const api = installJobsApi([job(1), job(2)]);
    const user = userEvent.setup();
    render(<JobsPage />);
    const item = await screen.findByRole("listitem", { name: "Job 1" });
    await user.click(within(item).getByRole("button", { name: "Edit" }));
    api.removeOnServer(job(1).id);
    await user.clear(screen.getByLabelText("Job title"));
    await user.type(screen.getByLabelText("Job title"), "Edited");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByRole("status")).toHaveTextContent(/no longer exists/i);
    expect(screen.getByRole("heading", { level: 2, name: "Add a job" })).toBeInTheDocument();
    expect(screen.queryByRole("listitem", { name: "Job 1" })).not.toBeInTheDocument();
    expect(screen.getByRole("listitem", { name: "Job 2" })).toBeInTheDocument();
  });

  it("explains an expired session instead of showing a raw error", async () => {
    const api = installJobsApi([]);
    const user = userEvent.setup();
    render(<JobsPage />);
    await screen.findByText("No target jobs yet.");
    api.failNext(401);
    await fillAndAdd(user, { "Job title": "Analyst" });
    expect(await screen.findByRole("alert")).toHaveTextContent(/session has expired/i);
    expect(screen.getByLabelText("Job title")).toHaveValue("Analyst");
  });

  it("offers a retry when the list fails to load, then enables the form", async () => {
    const api = installJobsApi([job(1)], { failLoad: true });
    const user = userEvent.setup();
    render(<JobsPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not load/i);
    expect(screen.getByLabelText("Job title")).toBeDisabled();

    api.setFailLoad(false);
    await user.click(screen.getByRole("button", { name: "Retry loading" }));
    expect(await screen.findByRole("listitem", { name: "Job 1" })).toBeInTheDocument();
    expect(screen.getByLabelText("Job title")).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Retry loading" })).not.toBeInTheDocument();
  });

  it("ties a field error to its input for assistive technology", async () => {
    installJobsApi([]);
    const user = userEvent.setup();
    render(<JobsPage />);
    await screen.findByText("No target jobs yet.");
    await fillAndAdd(user, {
      "Job title": "Analyst",
      "Job URL": "ftp://example.com",
    });

    const input = await screen.findByLabelText("Job URL");
    await waitFor(() => expect(input).toHaveAttribute("aria-invalid", "true"));
    const message = document.getElementById(input.getAttribute("aria-describedby") ?? "");
    expect(message).toHaveTextContent(/http/i);
    expect(screen.getByLabelText("Job title")).not.toHaveAttribute("aria-invalid");
  });

  it("announces success politely and returns focus to the title field", async () => {
    installJobsApi([]);
    const user = userEvent.setup();
    render(<JobsPage />);
    await screen.findByText("No target jobs yet.");
    await fillAndAdd(user, { "Job title": "Designer" });
    expect(await screen.findByRole("status")).toHaveTextContent("Job added.");
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    await waitFor(() => expect(screen.getByLabelText("Job title")).toHaveFocus());
  });

  it("names each list item by its heading so content stays available to screen readers", async () => {
    installJobsApi([job(1, { company: "Example Corp" }), job(2, { title: "Job 1" })]);
    render(<JobsPage />);
    const items = await screen.findAllByRole("listitem", { name: "Job 1" });
    expect(items).toHaveLength(2); // duplicate titles are allowed
    expect(items[0].getAttribute("aria-label")).toBeNull();
    expect(items[0].getAttribute("aria-labelledby")).toMatch(/^job-.*-title$/);
  });
});
