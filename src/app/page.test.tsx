import { render, screen } from "@testing-library/react";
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

  it("states the core evidence principle", () => {
    render(<Home />);
    expect(
      screen.getByText("Missing evidence does not imply missing ability."),
    ).toBeInTheDocument();
  });
});
