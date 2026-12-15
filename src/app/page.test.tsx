import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("Home page", () => {
  it("renders the app title and planned modules", () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Career Center" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Career Profile" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Gap Analysis" })).toBeInTheDocument();
  });

  it("links to the Career Profile page", () => {
    render(<Home />);
    expect(screen.getByRole("link", { name: "Career Profile" })).toHaveAttribute(
      "href",
      "/profile",
    );
  });

  it("links to the Gap Analysis page", () => {
    render(<Home />);
    expect(screen.getByRole("link", { name: "Gap Analysis" })).toHaveAttribute(
      "href",
      "/gap-analysis",
    );
  });

  // Same order as NAV_LINKS in src/app/AppHeader.tsx (the main navigation).
  const NAV_ORDER = [
    "/profile",
    "/experience",
    "/resume-import",
    "/jobs",
    "/interview",
    "/gap-analysis",
    "/portfolio",
    "/planner",
    "/applications",
  ];

  it.each([
    ["Job Center", "/jobs"],
    ["Portfolio", "/portfolio"],
    ["Planner", "/planner"],
    ["Applications", "/applications"],
  ])("shows %s as a level-2 heading link to %s", (name, href) => {
    render(<Home />);
    const heading = screen.getByRole("heading", { level: 2, name });
    expect(within(heading).getByRole("link", { name })).toHaveAttribute("href", href);
  });

  it("lists all nine modules in main navigation order", () => {
    render(<Home />);
    const list = screen.getByRole("list", { name: "Modules" });
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(9);
    const hrefs = items.map((item) =>
      within(item).getByRole("link").getAttribute("href"),
    );
    expect(hrefs).toEqual(NAV_ORDER);
  });

  it("states the core evidence principle", () => {
    render(<Home />);
    expect(
      screen.getByText("Missing evidence does not imply missing ability."),
    ).toBeInTheDocument();
  });
});
