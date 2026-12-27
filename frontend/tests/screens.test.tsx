import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { LessonCard } from "@/components/LessonCard";
import { COLLAPSED_KEY, WorldMap, ZOOMS, ZOOM_KEY, nodeX } from "@/components/WorldMap";
import type { World } from "@/lib/types";

const worlds: World[] = [
  {
    id: "llms",
    title: "LLMs",
    order: 1,
    status: "live",
    total_concepts: 20,
    authored_concepts: 3,
    completed_concepts: 1,
    boss_unlocked: false,
    concept_names: [],
    concepts: [
      { id: "tokenization", title: "Tokenization", difficulty: "beginner", state: "completed" },
      { id: "embeddings", title: "Embeddings", difficulty: "beginner", state: "available" },
      { id: "attention", title: "Attention", difficulty: "intermediate", state: "locked" },
    ],
  },
  {
    id: "rag",
    title: "RAG",
    order: 2,
    status: "locked",
    total_concepts: 3,
    authored_concepts: 0,
    completed_concepts: 0,
    boss_unlocked: false,
    concept_names: ["Chunking", "Reranking", "Vector search"],
    concepts: [],
  },
];

describe("WorldMap", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("shows locked worlds as locked with their concept names and no links", () => {
    render(<WorldMap worlds={worlds} />);
    const rag = screen.getByTestId("world-rag");
    expect(rag).toHaveAttribute("data-status", "locked");
    expect(within(rag).getByText(/locked/i)).toBeInTheDocument();
    for (const name of ["Chunking", "Reranking", "Vector search"]) {
      expect(within(rag).getByText(name)).toBeInTheDocument();
    }
    expect(within(rag).queryAllByRole("link")).toHaveLength(0);
  });

  it("links unlocked concepts but not locked ones", () => {
    render(<WorldMap worlds={worlds} />);
    expect(screen.getByRole("link", { name: "Tokenization" })).toHaveAttribute(
      "href",
      "/concepts/tokenization",
    );
    expect(screen.getByRole("link", { name: "Embeddings" })).toHaveAttribute(
      "href",
      "/concepts/embeddings",
    );
    expect(screen.getByText("Attention")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /attention/i })).not.toBeInTheDocument();
  });

  it("offers the boss only when it is unlocked", () => {
    const { rerender } = render(<WorldMap worlds={worlds} />);
    expect(screen.queryByRole("link", { name: /boss/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /boss locked/i })).toBeDisabled();

    rerender(<WorldMap worlds={[{ ...worlds[0], boss_unlocked: true }, worlds[1]]} />);
    expect(screen.getByRole("link", { name: /fight the boss/i })).toHaveAttribute(
      "href",
      "/worlds/llms/boss",
    );
  });

  it("lays the levels out as a path with the next level marked START", () => {
    render(<WorldMap worlds={worlds} />);
    const llms = screen.getByTestId("world-llms");
    const states = [...llms.querySelectorAll("[data-state]")].map((n) => n.getAttribute("data-state"));
    expect(states).toEqual(["completed", "available", "locked", "boss-locked"]);

    const current = screen.getByRole("link", { name: "Embeddings" });
    expect(current).toHaveAttribute("aria-current", "step");
    expect(llms.querySelectorAll(".level-start")).toHaveLength(1);
    expect(current.querySelector(".level-start")).toHaveTextContent("START");
    expect(screen.getByRole("link", { name: "Tokenization" })).not.toHaveAttribute("aria-current");
  });

  it("describes each level to screen readers without changing its link name", () => {
    render(<WorldMap worlds={worlds} />);
    expect(screen.getByRole("link", { name: "Tokenization" })).toHaveAccessibleDescription(
      "completed, beginner",
    );
    expect(screen.getByRole("link", { name: "Embeddings" })).toHaveAccessibleDescription(
      "available, beginner",
    );
    expect(screen.getByText(/locked: finish earlier concepts first/i)).toBeInTheDocument();
  });

  it("reports world progress as text and as a progress bar", () => {
    render(<WorldMap worlds={worlds} />);
    const llms = screen.getByTestId("world-llms");
    expect(within(llms).getByText(/^1 of 3 available concepts completed/)).toBeInTheDocument();
    const bar = within(llms).getByRole("progressbar", { name: /llms progress/i });
    expect(bar).toHaveAttribute("aria-valuenow", "1");
    expect(bar).toHaveAttribute("aria-valuemax", "3");
  });

  it("zig-zags the nodes across the width without leaving the map", () => {
    const xs = Array.from({ length: 30 }, (_, i) => nodeX(i));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(15);
    expect(Math.max(...xs)).toBeLessThanOrEqual(85);
    expect(new Set(xs).size).toBeGreaterThan(10);
    expect(xs.some((x) => x < 40) && xs.some((x) => x > 60)).toBe(true);
  });

  it("collapses and expands a world, hiding its levels from everyone", async () => {
    const user = userEvent.setup();
    render(<WorldMap worlds={worlds} />);
    const llms = screen.getByTestId("world-llms");
    const toggle = within(llms).getByRole("button", { name: /^collapse llms levels$/i });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Tokenization" })).toBeInTheDocument();

    await user.click(toggle);
    expect(llms).toHaveAttribute("data-collapsed", "true");
    const expand = within(llms).getByRole("button", { name: /^expand llms levels$/i });
    expect(expand).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Tokenization" })).not.toBeInTheDocument();
    expect(within(llms).getByText(/^1 of 3 available concepts completed/)).toBeInTheDocument();

    await user.click(expand);
    expect(screen.getByRole("link", { name: "Tokenization" })).toBeInTheDocument();
  });

  it("has no collapse button for a locked world", () => {
    render(<WorldMap worlds={worlds} />);
    expect(within(screen.getByTestId("world-rag")).queryByRole("button")).not.toBeInTheDocument();
  });

  it("collapses and expands all live worlds at once", async () => {
    const user = userEvent.setup();
    const two = [worlds[0], { ...worlds[0], id: "rag2", title: "RAG Two", order: 3 }, worlds[1]];
    render(<WorldMap worlds={two} />);
    expect(screen.getByRole("button", { name: "Expand all" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Collapse all" }));
    expect(screen.getByTestId("world-llms")).toHaveAttribute("data-collapsed", "true");
    expect(screen.getByTestId("world-rag2")).toHaveAttribute("data-collapsed", "true");
    expect(screen.getByTestId("world-rag")).toHaveAttribute("data-collapsed", "false");
    expect(screen.getByRole("button", { name: "Collapse all" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Expand all" }));
    expect(screen.getByTestId("world-llms")).toHaveAttribute("data-collapsed", "false");
    expect(screen.getByTestId("world-rag2")).toHaveAttribute("data-collapsed", "false");
  });

  it("remembers collapsed worlds between visits", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<WorldMap worlds={worlds} />);
    await user.click(screen.getByRole("button", { name: /^collapse llms levels$/i }));
    expect(JSON.parse(window.localStorage.getItem(COLLAPSED_KEY) ?? "[]")).toEqual(["llms"]);
    unmount();

    render(<WorldMap worlds={worlds} />);
    expect(screen.getByTestId("world-llms")).toHaveAttribute("data-collapsed", "true");
  });

  it("enlarges and shrinks the map within its limits and remembers the size", async () => {
    const user = userEvent.setup();
    const { container, unmount } = render(<WorldMap worlds={worlds} />);
    const map = container.querySelector(".world-map") as HTMLElement;
    const enlarge = screen.getByRole("button", { name: "Enlarge map" });
    const shrink = screen.getByRole("button", { name: "Shrink map" });
    expect(map.style.getPropertyValue("--s")).toBe("1");
    expect(shrink).toBeDisabled();
    expect(screen.getByText("100%")).toBeInTheDocument();

    await user.click(enlarge);
    expect(map.style.getPropertyValue("--s")).toBe(String(ZOOMS[1]));
    expect(screen.getByText("125%")).toBeInTheDocument();
    await user.click(enlarge);
    expect(map.style.getPropertyValue("--s")).toBe(String(ZOOMS[2]));
    expect(enlarge).toBeDisabled();
    expect(window.localStorage.getItem(ZOOM_KEY)).toBe(String(ZOOMS[2]));

    unmount();
    const again = render(<WorldMap worlds={worlds} />);
    expect((again.container.querySelector(".world-map") as HTMLElement).style.getPropertyValue("--s")).toBe(
      String(ZOOMS[2]),
    );

    await user.click(screen.getByRole("button", { name: "Shrink map" }));
    expect(screen.getByText("125%")).toBeInTheDocument();
  });

  it("ignores corrupt saved settings instead of crashing", () => {
    window.localStorage.setItem(ZOOM_KEY, "banana");
    window.localStorage.setItem(COLLAPSED_KEY, "{not json");
    const { container } = render(<WorldMap worlds={worlds} />);
    expect((container.querySelector(".world-map") as HTMLElement).style.getPropertyValue("--s")).toBe("1");
    expect(screen.getByTestId("world-llms")).toHaveAttribute("data-collapsed", "false");
  });
});

describe("LessonCard", () => {
  it("shows the last verified date and source links", () => {
    render(
      <LessonCard
        title="Tokenization"
        difficulty="beginner"
        lesson_md="A **tokenizer** splits text."
        last_verified="2026-12-12"
        sources={[
          { title: "HF tokenizer summary", url: "https://huggingface.co/docs/transformers/tokenizer_summary" },
          { title: "Bad link", url: "javascript:alert(1)" },
        ]}
      />,
    );
    expect(screen.getByText("2026-12-12")).toBeInTheDocument();
    expect(screen.getByText(/last verified/i)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /HF tokenizer summary/ });
    expect(link).toHaveAttribute("href", "https://huggingface.co/docs/transformers/tokenizer_summary");
    expect(screen.queryByRole("link", { name: /bad link/i })).not.toBeInTheDocument();
  });
});
