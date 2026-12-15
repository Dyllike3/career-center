import { useState } from "react";
import { cleanup, render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TargetJob } from "@/lib/contracts";
import { installJobsApi } from "@/test/jobsApi";
import { RequirementsPanel } from "./RequirementsPanel";
const quote = "1+ year of experience with TypeScript.";
const legacy: TargetJob = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Developer",
  description: quote,
  createdAt: "now",
  requirements: [
    {
      id: "22222222-2222-4222-8222-222222222222",
      name: "1+ year of experience with TypeScript",
      importance: "preferred",
      sourceQuote: quote,
    },
  ],
};
function Panel({ initial = legacy }: { initial?: TargetJob }) {
  const [job, setJob] = useState(initial);
  return <RequirementsPanel job={job} onJobChange={setJob} />;
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
describe("QA-1 explicit name corrections", () => {
  it("adds a grounded correction only on confirmation; keeps old identity/quote/importance until separately removed", async () => {
    const api = installJobsApi([legacy]);
    const user = userEvent.setup();
    render(<Panel />);
    const button = await screen.findByRole("button", {
      name: "Correct name for 1+ year of experience with TypeScript",
    });
    await user.click(button);
    const name = screen.getByRole("textbox", { name: "Corrected skill name" });
    await user.clear(name);
    await user.type(name, "TypeScript");
    expect(api.stored()[0].requirements).toEqual(legacy.requirements);
    await user.click(screen.getByRole("button", { name: "Save corrected requirement" }));
    await waitFor(() => expect(api.stored()[0].requirements).toHaveLength(2));
    expect(api.stored()[0].requirements[0]).toEqual(legacy.requirements[0]);
    expect(api.stored()[0].requirements[1]).toMatchObject({
      name: "TypeScript",
      importance: "preferred",
      sourceQuote: quote,
    });
    expect(api.requests().some((x) => x.startsWith("DELETE"))).toBe(false);
  });
  it("cancel and a failed correction retain the original and typed correction", async () => {
    const api = installJobsApi([legacy]);
    const user = userEvent.setup();
    render(<Panel />);
    await user.click(screen.getByRole("button", { name: /Correct name for/ }));
    await user.clear(screen.getByRole("textbox", { name: "Corrected skill name" }));
    await user.type(screen.getByRole("textbox", { name: "Corrected skill name" }), "TypeScript");
    api.failNext();
    await user.click(screen.getByRole("button", { name: "Save corrected requirement" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not save/i);
    expect(screen.getByRole("textbox", { name: "Corrected skill name" })).toHaveValue("TypeScript");
    expect(api.stored()[0].requirements).toEqual(legacy.requirements);
    await user.click(screen.getByRole("button", { name: "Cancel correction" }));
    expect(screen.queryByRole("textbox", { name: "Corrected skill name" })).not.toBeInTheDocument();
  });
  it("requires correction of a phrase proposal without auto-selecting or silently changing it", async () => {
    const initial = { ...legacy, description: "Experience with React.", requirements: [] };
    const api = installJobsApi([initial]);
    api.setModelOutput({
      requirements: [
        {
          name: "Experience with React",
          importance: "required",
          sourceQuote: "Experience with React.",
        },
      ],
    });
    const user = userEvent.setup();
    render(<Panel initial={initial} />);
    await user.click(screen.getByRole("button", { name: "Find requirements" }));
    const box = await screen.findByRole("checkbox", { name: "Experience with React", exact: true });
    expect(box).not.toBeChecked();
    const input = screen.getByRole("textbox", { name: "Skill name for Experience with React" });
    expect(input).toHaveValue("Experience with React");
    await user.click(box);
    await user.click(screen.getByRole("button", { name: "Save selected requirements" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/concise skill name/i);
    expect(api.stored()[0].requirements).toEqual([]);
    await user.clear(input);
    await user.type(input, "React");
    await user.click(screen.getByRole("button", { name: "Save selected requirements" }));
    await waitFor(() => expect(api.stored()[0].requirements[0]?.name).toBe("React"));
    expect(
      within(screen.getByRole("list", { name: "Saved requirements" })).getByText(
        "Experience with React.",
      ),
    ).toBeInTheDocument();
  });
});
