import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Experience, Project } from "@/lib/contracts";
import ExperiencePage from "./page";

type Call = { url: string; method: string; body: unknown };

const EXP: Experience = {
  id: "e1111111-1111-4111-8111-111111111111",
  title: "Software Engineering Intern",
  organization: "Example Corp",
  startDate: "2025-06-01",
  endDate: "2025-08-31",
};
const PROJ: Project = {
  id: "p1111111-1111-4111-8111-111111111111",
  name: "Career Center",
  skillNames: ["TypeScript"],
};

let calls: Call[];
let serverExperiences: Experience[];
let serverProjects: Project[];
let nextError: { status: number; body: unknown } | null;
let profileFails: boolean;

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

beforeEach(() => {
  calls = [];
  serverExperiences = [EXP];
  serverProjects = [PROJ];
  nextError = null;
  profileFails = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const method = (init?.method ?? "GET").toUpperCase();
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      calls.push({ url, method, body });
      if (method !== "GET" && nextError) {
        const e = nextError;
        nextError = null;
        return json(e.status, e.body);
      }
      if (url === "/api/profile" && profileFails) {
        return json(500, { error: { code: "internal_error", message: "Something went wrong." } });
      }
      if (url === "/api/profile") {
        return json(200, {
          data: {
            skills: [
              { id: "s1", name: "TypeScript", status: "unknown", evidence: [] },
              { id: "s2", name: "React", status: "self-reported", evidence: [] },
            ],
          },
        });
      }
      if (url === "/api/experiences" && method === "GET")
        return json(200, { data: { experiences: serverExperiences } });
      if (url === "/api/projects" && method === "GET")
        return json(200, { data: { projects: serverProjects } });
      if (url === "/api/experiences" && method === "POST")
        return json(200, { data: { id: "e-new", ...body } });
      if (url === "/api/projects" && method === "POST")
        return json(200, { data: { id: "p-new", ...body } });
      const m = url.match(/^\/api\/(experiences|projects)\/([^/]+)$/);
      if (m && method === "PUT") return json(200, { data: { id: m[2], ...body } });
      if (m && method === "DELETE") return json(200, { data: { id: m[2] } });
      return json(404, { error: { code: "not_found", message: "Not found." } });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const writes = () => calls.filter((c) => c.method !== "GET");

describe("Experience & Projects page", () => {
  it("lists the user's experiences and projects", async () => {
    render(<ExperiencePage />);
    const exp = await screen.findByRole("listitem", {
      name: "Experience: Software Engineering Intern, Example Corp",
    });
    expect(within(exp).getByText(/2025-06-01 – 2025-08-31/)).toBeInTheDocument();
    const proj = screen.getByRole("listitem", { name: "Project: Career Center" });
    expect(within(proj).getByText(/Skills: TypeScript/)).toBeInTheDocument();
  });

  it("shows empty states when there is nothing yet", async () => {
    serverExperiences = [];
    serverProjects = [];
    render(<ExperiencePage />);
    expect(await screen.findByText("No experience added yet.")).toBeInTheDocument();
    expect(screen.getByText("No projects added yet.")).toBeInTheDocument();
  });

  it("adds an experience", async () => {
    serverExperiences = [];
    const user = userEvent.setup();
    render(<ExperiencePage />);
    const form = await screen.findByRole("form", { name: "Add experience" });
    await user.type(within(form).getByLabelText("Job title"), "Teaching Assistant");
    await user.type(within(form).getByLabelText("Organization"), "Example University");
    await user.type(within(form).getByLabelText("Start date"), "2024-09-01");
    await user.type(within(form).getByLabelText("Experience description"), "Ran weekly labs.");
    await user.click(within(form).getByRole("button", { name: "Add experience" }));

    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]).toEqual({
      url: "/api/experiences",
      method: "POST",
      body: {
        title: "Teaching Assistant",
        organization: "Example University",
        startDate: "2024-09-01",
        endDate: "",
        description: "Ran weekly labs.",
      },
    });
    expect(
      await screen.findByRole("listitem", {
        name: "Experience: Teaching Assistant, Example University",
      }),
    ).toBeInTheDocument();
    expect(within(form).getByLabelText("Job title")).toHaveValue("");
  });

  it("shows the server's field messages and keeps the input when saving fails", async () => {
    nextError = {
      status: 400,
      body: {
        error: {
          code: "validation_failed",
          message: "Some fields are invalid.",
          fields: { endDate: "End date cannot be before the start date." },
        },
      },
    };
    const user = userEvent.setup();
    render(<ExperiencePage />);
    const form = await screen.findByRole("form", { name: "Add experience" });
    await user.type(within(form).getByLabelText("Job title"), "Intern");
    await user.type(within(form).getByLabelText("Organization"), "Example Corp");
    await user.click(within(form).getByRole("button", { name: "Add experience" }));
    expect(
      await within(form).findByText("End date cannot be before the start date."),
    ).toBeInTheDocument();
    expect(within(form).getByLabelText("Job title")).toHaveValue("Intern");
  });

  it("ties each field error to its input for assistive technology (A11Y-1)", async () => {
    nextError = {
      status: 400,
      body: {
        error: {
          code: "validation_failed",
          message: "Some fields are invalid.",
          fields: { endDate: "End date cannot be before the start date." },
        },
      },
    };
    const user = userEvent.setup();
    render(<ExperiencePage />);
    const form = await screen.findByRole("form", { name: "Add experience" });
    const title = within(form).getByLabelText("Job title");
    const end = within(form).getByLabelText("End date");
    expect(end).not.toHaveAttribute("aria-invalid");
    await user.type(title, "Intern");
    await user.type(within(form).getByLabelText("Organization"), "Example Corp");
    await user.click(within(form).getByRole("button", { name: "Add experience" }));
    await within(form).findByText("End date cannot be before the start date.");
    expect(end).toHaveAttribute("aria-invalid", "true");
    expect(end).toHaveAccessibleDescription(
      /Leave empty if you are still there\..*End date cannot be before the start date\./,
    );
    expect(title).not.toHaveAttribute("aria-invalid");
  });

  it("edits an experience in the same form", async () => {
    const user = userEvent.setup();
    render(<ExperiencePage />);
    const item = await screen.findByRole("listitem", {
      name: "Experience: Software Engineering Intern, Example Corp",
    });
    await user.click(
      within(item).getByRole("button", { name: "Edit experience: Software Engineering Intern" }),
    );
    const form = screen.getByRole("form", { name: "Edit experience" });
    expect(within(form).getByLabelText("Job title")).toHaveValue("Software Engineering Intern");
    await user.clear(within(form).getByLabelText("Job title"));
    await user.type(within(form).getByLabelText("Job title"), "Software Engineer");
    await user.click(within(form).getByRole("button", { name: "Save experience" }));
    await waitFor(() =>
      expect(writes()[0]).toMatchObject({ url: `/api/experiences/${EXP.id}`, method: "PUT" }),
    );
    expect(writes()[0].body).toMatchObject({
      title: "Software Engineer",
      organization: "Example Corp",
    });
    expect(
      await screen.findByRole("listitem", { name: "Experience: Software Engineer, Example Corp" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Add experience" })).toBeInTheDocument();
  });

  it("adds a project linked to profile skills chosen from checkboxes", async () => {
    serverProjects = [];
    const user = userEvent.setup();
    render(<ExperiencePage />);
    const form = await screen.findByRole("form", { name: "Add project" });
    await user.type(within(form).getByLabelText("Project name"), "Portfolio site");
    await user.type(within(form).getByLabelText("Project link"), "https://example.com/portfolio");
    await user.click(await within(form).findByRole("checkbox", { name: "React" }));
    await user.click(within(form).getByRole("button", { name: "Add project" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]).toEqual({
      url: "/api/projects",
      method: "POST",
      body: {
        name: "Portfolio site",
        description: "",
        url: "https://example.com/portfolio",
        skillNames: ["React"],
      },
    });
    expect(
      await screen.findByRole("listitem", { name: "Project: Portfolio site" }),
    ).toBeInTheDocument();
  });

  it("explains that linking a project does not change a skill's status", async () => {
    render(<ExperiencePage />);
    const form = await screen.findByRole("form", { name: "Add project" });
    expect(within(form).getByText(/does not change its status/i)).toBeInTheDocument();
  });

  it("does not delete a project or an experience when the user cancels (PROF-2)", async () => {
    const confirm = vi.fn(() => false);
    vi.stubGlobal("confirm", confirm);
    const user = userEvent.setup();
    render(<ExperiencePage />);
    const project = await screen.findByRole("listitem", { name: "Project: Career Center" });
    await user.click(
      within(project).getByRole("button", { name: "Delete project: Career Center" }),
    );
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('"Career Center"'));
    const exp = screen.getByRole("listitem", {
      name: "Experience: Software Engineering Intern, Example Corp",
    });
    await user.click(
      within(exp).getByRole("button", { name: "Delete experience: Software Engineering Intern" }),
    );
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('"Software Engineering Intern"'));
    expect(writes()).toEqual([]);
    expect(screen.getByRole("listitem", { name: "Project: Career Center" })).toBeInTheDocument();
  });

  it("deletes a project", async () => {
    vi.stubGlobal(
      "confirm",
      vi.fn(() => true),
    );
    const user = userEvent.setup();
    render(<ExperiencePage />);
    const item = await screen.findByRole("listitem", { name: "Project: Career Center" });
    await user.click(within(item).getByRole("button", { name: "Delete project: Career Center" }));
    await waitFor(() =>
      expect(writes()[0]).toEqual({
        url: `/api/projects/${PROJ.id}`,
        method: "DELETE",
        body: undefined,
      }),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("listitem", { name: "Project: Career Center" }),
      ).not.toBeInTheDocument(),
    );
  });

  it("deletes an experience (review E2)", async () => {
    vi.stubGlobal(
      "confirm",
      vi.fn(() => true),
    );
    const user = userEvent.setup();
    render(<ExperiencePage />);
    const name = "Experience: Software Engineering Intern, Example Corp";
    const item = await screen.findByRole("listitem", { name });
    await user.click(
      within(item).getByRole("button", { name: "Delete experience: Software Engineering Intern" }),
    );
    await waitFor(() =>
      expect(writes()[0]).toEqual({
        url: `/api/experiences/${EXP.id}`,
        method: "DELETE",
        body: undefined,
      }),
    );
    await waitFor(() => expect(screen.queryByRole("listitem", { name })).not.toBeInTheDocument());
  });

  it("edits a project, including its skill links (review E2)", async () => {
    const user = userEvent.setup();
    render(<ExperiencePage />);
    const item = await screen.findByRole("listitem", { name: "Project: Career Center" });
    await user.click(within(item).getByRole("button", { name: "Edit project: Career Center" }));
    const form = screen.getByRole("form", { name: "Edit project" });
    expect(within(form).getByLabelText("Project name")).toHaveValue("Career Center");
    expect(within(form).getByRole("checkbox", { name: "TypeScript" })).toBeChecked();
    await user.click(within(form).getByRole("checkbox", { name: "TypeScript" }));
    await user.click(within(form).getByRole("checkbox", { name: "React" }));
    await user.click(within(form).getByRole("button", { name: "Save project" }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]).toEqual({
      url: `/api/projects/${PROJ.id}`,
      method: "PUT",
      body: { name: "Career Center", description: "", url: "", skillNames: ["React"] },
    });
    expect(await screen.findByText("Skills: React")).toBeInTheDocument();
    expect(screen.getByRole("form", { name: "Add project" })).toBeInTheDocument();
  });

  it("shows a message without field details (e.g. the 100-item limit) as an alert (review E2)", async () => {
    const user = userEvent.setup();
    render(<ExperiencePage />);
    const form = await screen.findByRole("form", { name: "Add project" });
    await user.type(within(form).getByLabelText("Project name"), "One too many");
    nextError = {
      status: 400,
      body: {
        error: {
          code: "validation_failed",
          message: "You can store at most 100 projects. Delete one first.",
        },
      },
    };
    await user.click(within(form).getByRole("button", { name: "Add project" }));
    const projectsRegion = screen.getByRole("region", { name: "Projects" });
    expect(await within(projectsRegion).findByRole("alert")).toHaveTextContent(
      /at most 100 projects/,
    );
    expect(within(form).getByLabelText("Project name")).toHaveValue("One too many");
  });

  it("says so when the profile's skills could not be loaded (review L3)", async () => {
    profileFails = true;
    render(<ExperiencePage />);
    const form = await screen.findByRole("form", { name: "Add project" });
    expect(await within(form).findByText(/could not load your skills/i)).toBeInTheDocument();
    expect(within(form).queryByText(/add skills to your profile/i)).not.toBeInTheDocument();
  });
});
