"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ApiError, answerLabStep } from "@/lib/api";
import { useProfile } from "@/lib/profile-context";
import type { Answer, Lab } from "@/lib/types";
import { QuestionView, type Feedback } from "./QuestionView";
import { LabGuide } from "./LabGuide";
import { RealModePanel } from "./RealModePanel";
import { SafeMarkdown } from "./SafeMarkdown";
import { SandboxPanel } from "./SandboxPanel";

function TerminalOutput({ output }: { output: string }) {
  return (
    <section aria-label="Terminal output" data-testid="terminal-output">
      <pre className="terminal">
        <span aria-hidden="true">$ run{"\n"}</span>
        {output}
      </pre>
    </section>
  );
}

export function LabView({ lab }: { lab: Lab }) {
  const { refresh } = useProfile();
  const firstOpen = lab.steps.findIndex((step) => !lab.completed_step_ids.includes(step.id));
  const sandbox = lab.sandbox;
  const [activeIndex, setActiveIndex] = useState(firstOpen === -1 ? lab.steps.length : firstOpen);
  const [outputs, setOutputs] = useState<Record<string, string>>({});
  const [solved, setSolved] = useState(false);
  const [labDone, setLabDone] = useState(firstOpen === -1 && (!sandbox || lab.sandbox_completed));
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasAdvanced = useRef(false);

  useEffect(() => {
    if (hasAdvanced.current) headingRef.current?.focus();
  }, [activeIndex]);

  async function handleSubmit(stepId: string, answer: Answer) {
    setBusy(true);
    try {
      const result = await answerLabStep(lab.id, stepId, answer);
      if (result.correct) {
        if (result.mock_output) {
          const output = result.mock_output;
          setOutputs((prev) => ({ ...prev, [stepId]: output }));
        }
        setSolved(true);
        setFeedback({ kind: "correct", text: "Step complete!" });
        if (result.lab_completed) {
          setLabDone(true);
          refresh();
        }
      } else {
        setFeedback({ kind: "wrong", text: "Not quite. Adjust your answer and try again." });
      }
    } catch (error) {
      setFeedback({
        kind: "error",
        text: error instanceof ApiError ? error.detail : "Something went wrong. Try again.",
      });
    } finally {
      setBusy(false);
    }
  }

  function advance() {
    hasAdvanced.current = true;
    setSolved(false);
    setFeedback(null);
    setActiveIndex(activeIndex + 1);
  }

  const stepList =
    lab.steps.length > 0 ? (
      <ol className="space-y-4">
        {lab.steps.map((step, index) => {
          const status = index < activeIndex ? "done" : index === activeIndex ? "active" : "locked";
          return (
            <li key={step.id} data-step-status={status} className="panel space-y-3">
              {status === "active" ? (
                <h2 ref={headingRef} tabIndex={-1}>
                  Step {index + 1} of {lab.steps.length}
                </h2>
              ) : (
                <h2>
                  Step {index + 1} of {lab.steps.length}
                  <span className="sr-only">{status === "done" ? " (completed)" : " (locked)"}</span>
                </h2>
              )}

              {status === "locked" ? (
                <p className="text-muted">Finish the previous step to unlock this one.</p>
              ) : (
                <p>{step.prompt}</p>
              )}

              {status === "done" ? (
                <>
                  <p className="font-bold text-neon">
                    <span aria-hidden="true">✔ </span>Completed
                  </p>
                  {outputs[step.id] ? <TerminalOutput output={outputs[step.id]} /> : null}
                </>
              ) : null}

              {status === "active" ? (
                <QuestionView
                  key={step.id}
                  question={step.question}
                  busy={busy}
                  done={solved}
                  feedback={feedback}
                  submitLabel="Run step"
                  onSubmit={(answer) => handleSubmit(step.id, answer)}
                >
                  {solved && outputs[step.id] ? <TerminalOutput output={outputs[step.id]} /> : null}
                  {solved && !labDone && index < lab.steps.length - 1 ? (
                    <button type="button" className="btn" autoFocus onClick={advance}>
                      Next step
                    </button>
                  ) : null}
                </QuestionView>
              ) : null}
            </li>
          );
        })}
      </ol>
    ) : null;

  const realMode = lab.real_mode ? <RealModePanel promptTemplate={lab.real_mode.prompt_template} /> : null;

  const completion = labDone ? (
    <section className="panel space-y-3" aria-labelledby="lab-complete-title">
      <h2 id="lab-complete-title">Lab complete!</h2>
      <p>
        Nice work. You finished {sandbox && lab.steps.length === 0 ? "the sandbox in" : "every part of"} {lab.title}.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link href={`/concepts/${encodeURIComponent(lab.concept_id)}`} className="btn btn-secondary">
          Back to the lesson
        </Link>
        <Link href="/worlds" className="btn">
          Back to the map
        </Link>
      </div>
    </section>
  ) : null;

  if (sandbox) {
    return (
      <div className="space-y-5">
        <header className="panel">
          <h1>{lab.title}</h1>
        </header>
        <div className="lab-wide">
          <div className="lab-split">
          <div className="lab-left space-y-4" role="region" aria-label="Guide">
            <section className="panel space-y-3">
              <h2>What you will do</h2>
              <SafeMarkdown source={lab.intro_md} />
            </section>
            <LabGuide sandbox={sandbox} />
            {stepList}
            {realMode}
          </div>
          <div className="lab-right" role="region" aria-label="Sandbox area">
            <SandboxPanel
              labId={lab.id}
              sandbox={sandbox}
              alreadyCompleted={lab.sandbox_completed}
              onLabCompleted={() => {
                setLabDone(true);
                refresh();
              }}
            />
          </div>
          </div>
        </div>
        {completion}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="panel space-y-3">
        <h1>{lab.title}</h1>
        <SafeMarkdown source={lab.intro_md} />
      </header>
      {stepList}
      {realMode}
      {completion}
    </div>
  );
}
