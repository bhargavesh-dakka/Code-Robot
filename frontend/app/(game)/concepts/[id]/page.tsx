"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { ApiError, answerQuestion, getConcept } from "@/lib/api";
import { useProfile } from "@/lib/profile-context";
import { useApi } from "@/lib/useApi";
import type { Concept } from "@/lib/types";
import { LessonCard } from "@/components/LessonCard";
import { QuestionView, type Feedback } from "@/components/QuestionView";
import { SafeMarkdown } from "@/components/SafeMarkdown";
import { Results } from "@/components/Results";
import { ErrorPanel, Loading } from "@/components/StatusPanels";

export default function ConceptPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { data, error, loading, reload } = useApi(() => getConcept(id), `concept:${id}`);

  if (error) {
    const title =
      error.status === 403
        ? "This level is locked"
        : error.status === 404
          ? "Level not found"
          : "Could not load this level";
    return <ErrorPanel error={error} title={title} onRetry={error.status === 0 ? reload : undefined} />;
  }
  if (!data || loading) return <Loading label="Loading level..." />;
  return <ConceptLevel key={data.id} concept={data} />;
}

type Phase = "lesson" | "quiz" | "complete";

function ConceptLevel({ concept }: { concept: Concept }) {
  const { profile, refresh } = useProfile();
  const pending = concept.questions.filter((q) => !concept.solved_question_ids.includes(q.id));
  const [phase, setPhase] = useState<Phase>("lesson");
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [solved, setSolved] = useState(false);
  const [outOfHearts, setOutOfHearts] = useState(false);
  const [xpTotal, setXpTotal] = useState(0);
  const [completed, setCompleted] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasAdvanced = useRef(false);

  useEffect(() => {
    if (hasAdvanced.current) headingRef.current?.focus();
  }, [index, phase]);

  const alreadyDone = pending.length === 0;
  const question = pending[index];
  const isLast = index >= pending.length - 1;

  async function handleSubmit(answer: Parameters<typeof answerQuestion>[2]) {
    if (!question) return;
    setBusy(true);
    try {
      const result = await answerQuestion(concept.id, question.id, answer);
      setXpTotal((total) => total + result.xp_gained);
      setOutOfHearts(result.out_of_hearts);
      if (result.correct) {
        setSolved(true);
        setFeedback({
          kind: "correct",
          text: result.xp_gained > 0 ? `Correct! +${result.xp_gained} XP` : "Correct!",
        });
        if (result.concept_completed) setCompleted(true);
      } else {
        setFeedback({
          kind: "wrong",
          text: result.out_of_hearts
            ? "Not quite, and that was your last heart."
            : "Not quite. You lost a heart. Review the lesson and try again.",
        });
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setOutOfHearts(true);
        setFeedback(null);
      } else {
        setFeedback({
          kind: "error",
          text: error instanceof ApiError ? error.detail : "Something went wrong. Try again.",
        });
      }
    } finally {
      setBusy(false);
      refresh();
    }
  }

  function next() {
    hasAdvanced.current = true;
    setFeedback(null);
    setSolved(false);
    if (completed || isLast) {
      setPhase("complete");
    } else {
      setIndex(index + 1);
    }
  }

  if (phase === "complete" || (alreadyDone && phase === "quiz")) {
    return (
      <>
        <h1 ref={headingRef} tabIndex={-1} className="sr-only">
          {concept.title}: results
        </h1>
        <Results title={concept.title} xpGained={xpTotal} lab={concept.lab} />
      </>
    );
  }

  if (phase === "lesson") {
    return (
      <div className="space-y-5">
        <LessonCard
          title={concept.title}
          difficulty={concept.difficulty}
          lesson_md={concept.lesson_md}
          sources={concept.sources}
          last_verified={concept.last_verified}
        />
        <button
          type="button"
          className="btn"
          onClick={() => {
            hasAdvanced.current = true;
            setPhase("quiz");
          }}
        >
          {alreadyDone ? "See results" : "Start quiz"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="panel space-y-4" aria-labelledby="quiz-title">
        <h1 id="quiz-title" ref={headingRef} tabIndex={-1} className="text-base">
          {concept.title}: question {index + 1} of {pending.length}
        </h1>
        <QuestionView
          key={question.id}
          question={question}
          busy={busy}
          done={solved}
          outOfHearts={(outOfHearts || profile?.hearts === 0) && !solved}
          feedback={feedback}
          onSubmit={handleSubmit}
        >
          {solved ? (
            <button type="button" className="btn" autoFocus onClick={next}>
              {completed || isLast ? "Finish level" : "Next question"}
            </button>
          ) : null}
        </QuestionView>
      </section>
      <details className="panel">
        <summary className="cursor-pointer font-bold">Review the lesson</summary>
        <div className="mt-3">
          <SafeMarkdown source={concept.lesson_md} />
        </div>
      </details>
    </div>
  );
}
