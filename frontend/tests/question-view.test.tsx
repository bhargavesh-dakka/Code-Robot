import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { QuestionView } from "@/components/QuestionView";
import type { Question } from "@/lib/types";

const submitButton = () => screen.getByRole("button", { name: /submit answer/i });

describe("QuestionView", () => {
  it("multiple choice submits the selected option index", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const question: Question = {
      id: "q1",
      type: "multiple_choice",
      prompt: "Pick one",
      options: ["Alpha", "Beta", "Gamma"],
    };
    render(<QuestionView question={question} onSubmit={onSubmit} />);

    expect(screen.getByRole("radiogroup", { name: "Pick one" })).toBeInTheDocument();
    expect(submitButton()).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: "Beta" }));
    await user.click(submitButton());
    expect(onSubmit).toHaveBeenCalledWith(1);
  });

  it("ordering reorders via buttons and submits the displayed-index permutation", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const question: Question = {
      id: "q2",
      type: "ordering",
      prompt: "Arrange",
      items: ["A", "B", "C"],
    };
    render(<QuestionView question={question} onSubmit={onSubmit} />);

    expect(screen.getByRole("button", { name: "Move up: A" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Move up: C" }));
    await user.click(screen.getByRole("button", { name: "Move up: C" }));
    const items = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(items[0]).toContain("C");
    await user.click(submitButton());
    expect(onSubmit).toHaveBeenCalledWith([2, 0, 1]);
  });

  it("ordering starts from the displayed order", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <QuestionView
        question={{ id: "q2", type: "ordering", prompt: "Arrange", items: ["A", "B"] }}
        onSubmit={onSubmit}
      />,
    );
    await user.click(submitButton());
    expect(onSubmit).toHaveBeenCalledWith([0, 1]);
  });

  it("fill blank submits trimmed text", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const question: Question = { id: "q3", type: "fill_blank", prompt: "Units are called ___." };
    render(<QuestionView question={question} onSubmit={onSubmit} />);

    expect(submitButton()).toBeDisabled();
    await user.type(screen.getByLabelText("Units are called ___."), "  tokens  {Enter}");
    expect(onSubmit).toHaveBeenCalledWith("tokens");
  });

  it("match pairs needs every left item matched, then submits the pairs", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const question: Question = {
      id: "q4",
      type: "match_pairs",
      prompt: "Match them",
      left_items: ["Cat", "Dog"],
      right_items: ["Meow", "Woof"],
    };
    render(<QuestionView question={question} onSubmit={onSubmit} />);

    await user.selectOptions(screen.getByLabelText("Cat"), "Meow");
    expect(submitButton()).toBeDisabled();
    await user.selectOptions(screen.getByLabelText("Dog"), "Woof");
    await user.click(submitButton());
    expect(onSubmit).toHaveBeenCalledWith([
      ["Cat", "Meow"],
      ["Dog", "Woof"],
    ]);
  });

  it("out of hearts shows the refill message and disables submit", () => {
    const question: Question = {
      id: "q1",
      type: "multiple_choice",
      prompt: "Pick one",
      options: ["Alpha", "Beta"],
    };
    render(<QuestionView question={question} onSubmit={vi.fn()} outOfHearts />);

    expect(screen.getByTestId("out-of-hearts")).toHaveTextContent(/refill over time/i);
    expect(submitButton()).toBeDisabled();
    expect(screen.getByRole("radio", { name: "Alpha" })).toBeDisabled();
  });

  it("announces feedback in a live region", () => {
    const question: Question = { id: "q3", type: "fill_blank", prompt: "Say ___" };
    render(
      <QuestionView
        question={question}
        onSubmit={vi.fn()}
        feedback={{ kind: "wrong", text: "Not quite." }}
      />,
    );
    expect(screen.getByRole("status", { name: "" })).toHaveTextContent("Not quite.");
  });
});
