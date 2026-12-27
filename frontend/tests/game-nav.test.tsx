import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GameNav } from "@/components/GameNav";

const pathname = vi.hoisted(() => ({ current: "/worlds" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

const currentPage = () => screen.queryByRole("link", { current: "page" });

describe("GameNav", () => {
  beforeEach(() => {
    pathname.current = "/worlds";
  });

  it("links to the map, profile and title screen", () => {
    render(<GameNav />);
    expect(screen.getByRole("navigation", { name: "Game" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "World map" })).toHaveAttribute("href", "/worlds");
    expect(screen.getByRole("link", { name: "Profile" })).toHaveAttribute("href", "/profile");
    expect(screen.getByRole("link", { name: "Title screen" })).toHaveAttribute("href", "/");
  });

  it.each([
    ["/worlds", "World map"],
    ["/worlds/rag/boss", "World map"],
    ["/concepts/tokenization", "World map"],
    ["/labs/tokenizer-pipeline-lab", "World map"],
    ["/placement", "World map"],
    ["/profile", "Profile"],
  ])("marks the right tab as the current page on %s", (path, label) => {
    pathname.current = path;
    render(<GameNav />);
    expect(currentPage()).toHaveAccessibleName(label);
    expect(screen.getAllByRole("link", { current: "page" })).toHaveLength(1);
    expect(currentPage()).toHaveAttribute("data-active", "true");
  });

  it("does not mark a similarly named path as current", () => {
    pathname.current = "/worldsomething";
    render(<GameNav />);
    expect(currentPage()).toBeNull();
  });

  it("hides the decorative icons and active marker from screen readers", () => {
    const { container } = render(<GameNav />);
    const icons = container.querySelectorAll("svg");
    expect(icons).toHaveLength(3);
    icons.forEach((icon) => expect(icon).toHaveAttribute("aria-hidden", "true"));
    expect(container.querySelector(".nav-tab-marker")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("link", { name: "World map" })).toBeInTheDocument();
  });
});
