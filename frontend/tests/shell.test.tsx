import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CrtFrame, CRT_STORAGE_KEY } from "@/components/CrtFrame";
import { Hud } from "@/components/Hud";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import { mockMatchMedia } from "./helpers";

describe("Hud", () => {
  it("renders xp, level, hearts and streak", () => {
    render(<Hud xp={230} level={3} hearts={4} streak={7} />);
    expect(screen.getByTestId("hud-xp-value")).toHaveTextContent("230");
    expect(screen.getByTestId("hud-level-value")).toHaveTextContent("3");
    expect(screen.getByText("Hearts: 4 of 5")).toBeInTheDocument();
    expect(screen.getByTestId("hud-hearts")).toHaveAttribute("data-value", "4");
    expect(screen.getByTestId("hud-streak-value")).toHaveTextContent("7");
  });
});

describe("CrtFrame", () => {
  it("has effects off when the user prefers reduced motion", () => {
    mockMatchMedia(true);
    const { container } = render(
      <CrtFrame>
        <p>Lesson text</p>
      </CrtFrame>,
    );
    expect(container.firstElementChild).toHaveAttribute("data-crt", "off");
    expect(screen.queryByTestId("crt-overlay")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /crt effects/i })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("has effects on by default and persists the toggle in localStorage", async () => {
    mockMatchMedia(false);
    const user = userEvent.setup();
    const { container } = render(
      <CrtFrame>
        <p>Lesson text</p>
      </CrtFrame>,
    );
    expect(container.firstElementChild).toHaveAttribute("data-crt", "on");
    expect(screen.getByTestId("crt-overlay")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /crt effects/i }));
    expect(container.firstElementChild).toHaveAttribute("data-crt", "off");
    expect(window.localStorage.getItem(CRT_STORAGE_KEY)).toBe("off");
  });

  it("honours a saved choice over the reduced-motion default", () => {
    mockMatchMedia(true);
    window.localStorage.setItem(CRT_STORAGE_KEY, "on");
    const { container } = render(<CrtFrame>content</CrtFrame>);
    expect(container.firstElementChild).toHaveAttribute("data-crt", "on");
  });
});

describe("SafeMarkdown", () => {
  it("renders <script> and <img onerror> as text, never as elements", () => {
    const source = [
      "Intro <script>alert(1)</script> and <img src=x onerror=\"alert(2)\"> end.",
      "",
      "<script>alert(3)</script>",
      "",
      "<img src=y onerror=\"alert(4)\">",
      "",
      "**bold** stays formatted",
    ].join("\n");
    const { container } = render(<SafeMarkdown source={source} />);

    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("[onerror]")).toBeNull();
    expect(container.textContent).toContain("<script>alert(1)</script>");
    expect(container.textContent).toContain("onerror");
    expect(container.querySelector("strong")).toHaveTextContent("bold");
  });

  it("renders GFM tables as real tables, with raw HTML still disabled", () => {
    const source = "| Term | idf |\n|---|---|\n| rare | 4.56 |\n\n<b>raw</b>";
    const { container } = render(<SafeMarkdown source={source} />);
    expect(container.querySelector("table")).not.toBeNull();
    expect(container.querySelectorAll("td")).toHaveLength(2);
    expect(container.querySelector("b")).toBeNull();
  });

  it("makes code blocks keyboard-focusable so scrolling them is possible", () => {
    const { container } = render(<SafeMarkdown source={"```\nvery long line\n```"} />);
    const pre = container.querySelector("pre");
    expect(pre).toHaveAttribute("tabindex", "0");
    expect(pre).toHaveAttribute("aria-label", "Code example");
  });

  it("drops javascript: link targets", () => {
    const { container } = render(<SafeMarkdown source="[click](javascript:alert(1))" />);
    const href = container.querySelector("a")?.getAttribute("href") ?? "";
    expect(href).not.toContain("javascript:");
  });
});
