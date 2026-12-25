"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Answer, Question } from "@/lib/types";
import { QuestionView } from "./QuestionView";

interface AnswerCollectorProps<Q extends Question> {
  questions: Q[];
  finishLabel: string;
  busy?: boolean;
  error?: string | null;
  onFinish: (answers: Record<string, Answer>) => void | Promise<void>;
  renderMeta?: (question: Q) => ReactNode;
}

/** Walks through questions one at a time without grading, then hands all answers over at once. */
export function AnswerCollector<Q extends Question>({
  questions,
  finishLabel,
  busy = false,
  error = null,
  onFinish,
  renderMeta,
}: AnswerCollectorProps<Q>) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const headingRef = useRef<HTMLParagraphElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [index]);

  const question = questions[index];
  if (!question) return null;
  const isLast = index === questions.length - 1;

  function handleSubmit(answer: Answer) {
    const next = { ...answers, [question.id]: answer };
    setAnswers(next);
    if (isLast) return onFinish(next);
    setIndex(index + 1);
  }

  return (
    <section className="panel space-y-4" aria-label="Questions">
      <p ref={headingRef} tabIndex={-1} className="font-pixel text-xs text-neon">
        Question {index + 1} of {questions.length}
      </p>
      {renderMeta ? renderMeta(question) : null}
      <QuestionView
        key={question.id}
        question={question}
        busy={busy}
        onSubmit={handleSubmit}
        submitLabel={isLast ? finishLabel : "Lock in answer"}
        feedback={isLast && error ? { kind: "error", text: error } : null}
      />
    </section>
  );
}
