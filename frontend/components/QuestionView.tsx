"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type {
  Answer,
  FillBlankQuestion,
  MatchPairsQuestion,
  MultipleChoiceQuestion,
  OrderingQuestion,
  Question,
} from "@/lib/types";

export interface Feedback {
  kind: "correct" | "wrong" | "error";
  text: string;
}

interface QuestionViewProps {
  question: Question;
  onSubmit: (answer: Answer) => void | Promise<void>;
  busy?: boolean;
  /** Inputs become read-only, e.g. after a correct answer. */
  done?: boolean;
  outOfHearts?: boolean;
  feedback?: Feedback | null;
  submitLabel?: string;
  children?: ReactNode;
}

interface InputProps<Q extends Question> {
  question: Q;
  promptId: string;
  disabled: boolean;
  onChange: (answer: Answer | null) => void;
}

export const OUT_OF_HEARTS_MESSAGE =
  "You are out of hearts. Hearts refill over time (1 every 30 minutes), so come back soon to keep playing.";

function initialAnswer(question: Question): Answer | null {
  switch (question.type) {
    case "ordering":
      return question.items.map((_, index) => index);
    case "fill_blank":
      return "";
    case "match_pairs":
      return question.left_items.map((left): [string, string] => [left, ""]);
    default:
      return null;
  }
}

function isComplete(answer: Answer | null): boolean {
  if (answer === null) return false;
  if (typeof answer === "string") return answer.trim().length > 0;
  if (Array.isArray(answer) && answer.length > 0 && Array.isArray(answer[0])) {
    return (answer as [string, string][]).every(([, right]) => right !== "");
  }
  return true;
}

export function QuestionView({
  question,
  onSubmit,
  busy = false,
  done = false,
  outOfHearts = false,
  feedback = null,
  submitLabel = "Submit answer",
  children,
}: QuestionViewProps) {
  const promptId = useId();
  const [answer, setAnswer] = useState<Answer | null>(() => initialAnswer(question));
  const inputsDisabled = done || outOfHearts;
  const canSubmit = !inputsDisabled && isComplete(answer);

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!canSubmit || busy || answer === null) return;
    void onSubmit(typeof answer === "string" ? answer.trim() : answer);
  }

  const inputProps = { promptId, disabled: inputsDisabled, onChange: setAnswer };

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={busy} className="space-y-4">
      {question.type === "multiple_choice" ? (
        <MultipleChoiceInput question={question} {...inputProps} />
      ) : question.type === "ordering" ? (
        <OrderingInput question={question} {...inputProps} />
      ) : question.type === "fill_blank" ? (
        <FillBlankInput question={question} {...inputProps} />
      ) : (
        <MatchPairsInput question={question} {...inputProps} />
      )}

      <div>
        <button type="submit" className="btn" disabled={!canSubmit}>
          {busy ? "Checking..." : submitLabel}
        </button>
      </div>

      <div role="status" aria-live="polite" data-testid="feedback" className="space-y-2">
        {feedback ? (
          <p
            className={
              feedback.kind === "correct" ? "font-bold text-neon" : "font-bold text-danger"
            }
          >
            <span aria-hidden="true">{feedback.kind === "correct" ? "✔ " : "✖ "}</span>
            {feedback.text}
          </p>
        ) : null}
        {outOfHearts ? (
          <p data-testid="out-of-hearts" className="font-bold text-magenta">
            {OUT_OF_HEARTS_MESSAGE}
          </p>
        ) : null}
      </div>

      {children}
    </form>
  );
}

function MultipleChoiceInput({
  question,
  promptId,
  disabled,
  onChange,
}: InputProps<MultipleChoiceQuestion>) {
  const name = useId();
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <div>
      <p id={promptId} className="mb-3 font-bold">
        {question.prompt}
      </p>
      <div role="radiogroup" aria-labelledby={promptId} className="space-y-2">
        {question.options.map((option, index) => (
          <label
            key={index}
            className="flex cursor-pointer items-start gap-3 border-2 border-neon-dim bg-black p-3 has-[:checked]:border-magenta has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#00e5ff]"
          >
            <input
              type="radio"
              name={name}
              value={index}
              checked={selected === index}
              disabled={disabled}
              className="mt-1.5 h-4 w-4 accent-[#39ff14]"
              onChange={() => {
                setSelected(index);
                onChange(index);
              }}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </div>
  );
}

function OrderingInput({ question, promptId, disabled, onChange }: InputProps<OrderingQuestion>) {
  const base = useId();
  const [order, setOrder] = useState<number[]>(() => question.items.map((_, index) => index));
  const [announcement, setAnnouncement] = useState("");
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    if (!pendingFocus.current) return;
    const target = document.getElementById(pendingFocus.current);
    pendingFocus.current = null;
    target?.focus();
  }, [order]);

  function move(position: number, delta: -1 | 1) {
    const target = position + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[position], next[target]] = [next[target], next[position]];
    const itemIndex = order[position];
    const atEdge = delta === -1 ? target === 0 : target === order.length - 1;
    // Keep focus on the moved item's button; at an edge that direction is disabled.
    const direction = atEdge ? (delta === -1 ? "down" : "up") : delta === -1 ? "up" : "down";
    pendingFocus.current = `${base}-${direction}-${itemIndex}`;
    setOrder(next);
    setAnnouncement(`${question.items[itemIndex]} moved to position ${target + 1} of ${order.length}`);
    onChange(next);
  }

  return (
    <div>
      <p id={promptId} className="mb-3 font-bold">
        {question.prompt}
      </p>
      <p className="mb-2 text-sm text-muted">
        Use the move up and move down buttons to arrange the items in the correct order.
      </p>
      <ol aria-labelledby={promptId} className="space-y-2">
        {order.map((itemIndex, position) => {
          const item = question.items[itemIndex];
          return (
            <li
              key={itemIndex}
              className="flex items-center justify-between gap-3 border-2 border-neon-dim bg-black p-3"
            >
              <span>
                <span aria-hidden="true" className="mr-2 font-pixel text-xs text-neon">
                  {position + 1}.
                </span>
                {item}
              </span>
              <span className="flex shrink-0 gap-2">
                <button
                  type="button"
                  id={`${base}-up-${itemIndex}`}
                  className="btn btn-secondary px-3 py-2"
                  aria-label={`Move up: ${item}`}
                  disabled={disabled || position === 0}
                  onClick={() => move(position, -1)}
                >
                  <span aria-hidden="true">▲</span>
                </button>
                <button
                  type="button"
                  id={`${base}-down-${itemIndex}`}
                  className="btn btn-secondary px-3 py-2"
                  aria-label={`Move down: ${item}`}
                  disabled={disabled || position === order.length - 1}
                  onClick={() => move(position, 1)}
                >
                  <span aria-hidden="true">▼</span>
                </button>
              </span>
            </li>
          );
        })}
      </ol>
      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}

function FillBlankInput({ question, promptId, disabled, onChange }: InputProps<FillBlankQuestion>) {
  const inputId = useId();
  const [value, setValue] = useState("");

  return (
    <div>
      <label id={promptId} htmlFor={inputId} className="mb-3 block font-bold">
        {question.prompt}
      </label>
      <input
        id={inputId}
        type="text"
        value={value}
        disabled={disabled}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className="field w-full max-w-md"
        onChange={(event) => {
          setValue(event.target.value);
          onChange(event.target.value);
        }}
      />
    </div>
  );
}

function MatchPairsInput({
  question,
  promptId,
  disabled,
  onChange,
}: InputProps<MatchPairsQuestion>) {
  const base = useId();
  const [rights, setRights] = useState<string[]>(() => question.left_items.map(() => ""));

  function choose(index: number, value: string) {
    const next = [...rights];
    next[index] = value;
    setRights(next);
    onChange(question.left_items.map((left, i): [string, string] => [left, next[i]]));
  }

  return (
    <div>
      <p id={promptId} className="mb-3 font-bold">
        {question.prompt}
      </p>
      <ul className="space-y-3">
        {question.left_items.map((left, index) => (
          <li key={index} className="flex flex-wrap items-center gap-3">
            <label htmlFor={`${base}-${index}`} className="min-w-40 font-bold">
              {left}
            </label>
            <select
              id={`${base}-${index}`}
              value={rights[index]}
              disabled={disabled}
              className="field"
              onChange={(event) => choose(index, event.target.value)}
            >
              <option value="">Choose a match...</option>
              {question.right_items.map((right) => (
                <option key={right} value={right}>
                  {right}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
    </div>
  );
}
