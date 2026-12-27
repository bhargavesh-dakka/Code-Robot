import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Lab, World } from "@/lib/types";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  answerLabStep: vi.fn(),
  getPlacement: vi.fn(),
  submitPlacement: vi.fn(),
  getWorlds: vi.fn(),
}));

import * as api from "@/lib/api";
import { LabView } from "@/components/LabView";
import { PlacementQuiz } from "@/components/PlacementQuiz";

const lab: Lab = {
  id: "tokenizer-lab",
  title: "Tokenizer lab",
  concept_id: "tokenization",
  intro_md: "Count some tokens.",
  real_mode: null,
  sandbox: null,
  sandbox_completed: false,
  completed_step_ids: [],
  steps: [
    {
      id: "s1",
      prompt: "Fill in the call",
      question: { id: "lq1", type: "fill_blank", prompt: "tokenizer.___(text)" },
    },
  ],
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe("LabView", () => {
  it("reveals mock output only after a correct step", async () => {
    const user = userEvent.setup();
    vi.mocked(api.answerLabStep).mockResolvedValue({
      correct: true,
      mock_output: "tokens: 5",
      lab_completed: true,
    });
    render(<LabView lab={lab} />);

    expect(screen.queryByTestId("terminal-output")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("tokenizer.___(text)"), "encode");
    await user.click(screen.getByRole("button", { name: /run step/i }));

    expect(await screen.findByText("tokens: 5")).toBeInTheDocument();
    expect(api.answerLabStep).toHaveBeenCalledWith("tokenizer-lab", "s1", "encode");
    expect(screen.getByText(/lab complete/i)).toBeInTheDocument();
  });

  it("shows a retry message and no output after a wrong answer", async () => {
    const user = userEvent.setup();
    vi.mocked(api.answerLabStep).mockResolvedValue({
      correct: false,
      mock_output: null,
      lab_completed: false,
    });
    render(<LabView lab={lab} />);

    await user.type(screen.getByLabelText("tokenizer.___(text)"), "nope");
    await user.click(screen.getByRole("button", { name: /run step/i }));

    expect(await screen.findByText(/try again/i)).toBeInTheDocument();
    expect(screen.queryByTestId("terminal-output")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /run step/i })).toBeEnabled();
  });
});

const worlds: World[] = [
  {
    id: "llms",
    title: "LLMs",
    order: 1,
    status: "live",
    total_concepts: 2,
    authored_concepts: 2,
    completed_concepts: 0,
    boss_unlocked: false,
    concept_names: [],
    concepts: [{ id: "tokenization", title: "Tokenization", difficulty: "beginner", state: "available" }],
  },
];

describe("Placement", () => {
  beforeEach(() => {
    vi.mocked(api.getWorlds).mockResolvedValue(worlds);
    vi.mocked(api.getPlacement).mockResolvedValue({
      taken: false,
      questions: [
        { id: "p1", type: "fill_blank", prompt: "Units are called ___.", tier: "beginner" },
      ],
    });
  });

  it("skip goes to the world map", async () => {
    render(<PlacementQuiz />);
    expect(screen.getByRole("link", { name: /skip placement/i })).toHaveAttribute("href", "/worlds");
    await screen.findByText(/question 1 of 1/i);
  });

  it("result lists the completed concepts", async () => {
    const user = userEvent.setup();
    vi.mocked(api.submitPlacement).mockResolvedValue({
      passed_tiers: ["beginner"],
      completed_concept_ids: ["tokenization"],
    });
    render(<PlacementQuiz />);

    await user.type(await screen.findByLabelText("Units are called ___."), "tokens");
    await user.click(screen.getByRole("button", { name: /finish placement/i }));

    await waitFor(() => expect(api.submitPlacement).toHaveBeenCalledWith({ p1: "tokens" }));
    expect(await screen.findByText("Placement complete")).toBeInTheDocument();
    expect(await screen.findByText("Tokenization")).toBeInTheDocument();
    expect(screen.getByText("beginner")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /world map/i })).toHaveAttribute("href", "/worlds");
  });

  it("tells the learner when placement was already taken", async () => {
    vi.mocked(api.getPlacement).mockResolvedValue({ taken: true, questions: [] });
    render(<PlacementQuiz />);
    expect(await screen.findByRole("heading", { name: /already taken/i })).toBeInTheDocument();
  });
});
