import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LessonCard } from "@/components/LessonCard";
import { WorldMap } from "@/components/WorldMap";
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
