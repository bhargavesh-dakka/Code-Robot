"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ApiError, completeSandbox, getSandboxSolution } from "@/lib/api";
import { runPython, warmPython } from "@/lib/python-sandbox";
import { runSandbox, type SandboxRunResult } from "@/lib/sandbox";
import type { Sandbox } from "@/lib/types";
import { SafeMarkdown } from "./SafeMarkdown";

type Outcome = { kind: "run" | "check"; result: SandboxRunResult };

const show = (value: unknown) => (value === undefined ? "undefined" : JSON.stringify(value));

function Results({ outcome }: { outcome: Outcome }) {
  const { result, kind } = outcome;
  const passed = result.results.filter((r) => r.passed).length;
  const logs = result.logs.join("\n");

  return (
    <div className="space-y-3" data-testid="sandbox-results">
      {result.timedOut || result.error ? (
        <p role="alert" className="font-bold text-danger">
          {result.error}
        </p>
      ) : null}

      {kind === "run" && !result.error ? (
        <p className="text-sm text-muted">{logs ? "Console output:" : "Your code ran without printing anything."}</p>
      ) : null}
      {logs ? (
        <pre className="terminal" aria-label="Console output">
          {logs}
        </pre>
      ) : null}

      {kind === "check" ? (
        <>
          <p className={passed === result.results.length ? "font-bold text-neon" : "font-bold"}>
            {passed} of {result.results.length} tests passed
          </p>
          <ul className="space-y-2">
            {result.results.map((test) => (
              <li key={test.name} data-passed={test.passed ? "true" : "false"}>
                <span aria-hidden="true">{test.passed ? "✔ " : "✘ "}</span>
                <span className="sr-only">{test.passed ? "Passed: " : "Failed: "}</span>
                {test.name}
                {!test.passed && !result.error ? (
                  <span className="block pl-6 text-sm text-muted">
                    {test.error ? `Error: ${test.error}` : `Got ${show(test.actual)}`}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

export function SandboxPanel({
  labId,
  sandbox,
  alreadyCompleted,
  onLabCompleted,
}: {
  labId: string;
  sandbox: Sandbox;
  alreadyCompleted: boolean;
  onLabCompleted: () => void;
}) {
  const [code, setCode] = useState(sandbox.starter_code);
  const [running, setRunning] = useState(false);
  const [loadingPython, setLoadingPython] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [completed, setCompleted] = useState(alreadyCompleted);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [solution, setSolution] = useState<string | null>(null);
  const [solutionError, setSolutionError] = useState<string | null>(null);
  // Tab inserts spaces, but never traps the keyboard: Esc switches it off until the next keystroke.
  const tabInserts = useRef(true);
  const editor = useRef<HTMLTextAreaElement>(null);
  const isPython = sandbox.language === "python";
  const indent = isPython ? "    " : "  ";

  // Loading Python takes a few seconds; start as soon as the lab opens so the first Run is quick.
  useEffect(() => {
    if (isPython) warmPython();
  }, [isPython]);

  async function execute(kind: Outcome["kind"]) {
    setRunning(true);
    setSaveError(null);
    try {
      const tests = kind === "check" ? sandbox.tests : [];
      const result = isPython
        ? await runPython(code, tests, { onLoading: () => setLoadingPython(true) })
        : await runSandbox(code, tests);
      setLoadingPython(false);
      setOutcome({ kind, result });
      const solved =
        kind === "check" && !result.error && result.results.length > 0 && result.results.every((r) => r.passed);
      if (solved && !completed) {
        try {
          const saved = await completeSandbox(labId);
          setCompleted(true);
          if (saved.lab_completed) onLabCompleted();
        } catch (error) {
          setSaveError(
            error instanceof ApiError ? error.detail : "Your solution passed, but progress could not be saved.",
          );
        }
      }
    } finally {
      setRunning(false);
      setLoadingPython(false);
    }
  }

  async function revealSolution() {
    setSolutionError(null);
    try {
      setSolution((await getSandboxSolution(labId)).solution_code);
    } catch (error) {
      setSolutionError(error instanceof ApiError ? error.detail : "Could not load the solution.");
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      tabInserts.current = false;
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      void execute("check");
      return;
    }
    if (event.key === "Tab" && !event.shiftKey && tabInserts.current) {
      event.preventDefault();
      const el = event.currentTarget;
      const { selectionStart, selectionEnd, value } = el;
      const next = `${value.slice(0, selectionStart)}${indent}${value.slice(selectionEnd)}`;
      setCode(next);
      requestAnimationFrame(() =>
        el.setSelectionRange(selectionStart + indent.length, selectionStart + indent.length),
      );
      return;
    }
    if (event.key !== "Tab" && event.key !== "Shift") tabInserts.current = true;
  }

  const allPassed =
    outcome?.kind === "check" &&
    !outcome.result.error &&
    outcome.result.results.length > 0 &&
    outcome.result.results.every((r) => r.passed);

  return (
    <section className="panel space-y-4" aria-labelledby="sandbox-title" data-testid="sandbox">
      <h2 id="sandbox-title">Sandbox</h2>
      <SafeMarkdown source={sandbox.task_md} />

      <div className="space-y-2">
        <label htmlFor="sandbox-code" className="font-bold">
          Your code ({isPython ? "Python" : "JavaScript"})
        </label>
        <textarea
          id="sandbox-code"
          ref={editor}
          className="field code-editor"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          onKeyDown={onKeyDown}
          rows={Math.min(24, Math.max(10, code.split("\n").length + 2))}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          aria-describedby="sandbox-editor-help"
        />
        <p id="sandbox-editor-help" className="text-sm text-muted">
          Tab inserts spaces. To move to the next control, press Esc and then Tab. Ctrl+Enter checks your answer.
          Your code runs only in this browser tab, with no network access.
          {isPython ? " Python loads once per visit (a few MB, then cached by your browser)." : ""}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" disabled={running} onClick={() => void execute("check")}>
          {running ? (loadingPython ? "Loading Python..." : "Running...") : "Check answer"}
        </button>
        <button type="button" className="btn btn-secondary" disabled={running} onClick={() => void execute("run")}>
          Run
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={running}
          onClick={() => {
            setCode(sandbox.starter_code);
            setOutcome(null);
          }}
        >
          Reset code
        </button>
      </div>

      <div aria-live="polite" aria-atomic="false">
        {outcome ? <Results outcome={outcome} /> : <p className="text-sm text-muted">Results appear here.</p>}
        {allPassed ? (
          <p className="mt-3 font-bold text-neon" data-testid="sandbox-solved">
            <span aria-hidden="true">★ </span>
            Sandbox solved!
          </p>
        ) : null}
        {completed && !allPassed ? <p className="mt-3 text-sm text-neon">You already solved this sandbox.</p> : null}
        {saveError ? (
          <p role="alert" className="mt-3 text-danger">
            {saveError}
          </p>
        ) : null}
      </div>

      <div className="space-y-2 border-t-2 border-neon-dim pt-3">
        {solution === null ? (
          <button type="button" className="btn btn-secondary" onClick={() => void revealSolution()}>
            Stuck? Show the solution
          </button>
        ) : (
          <>
            <h3>Reference solution</h3>
            <pre className="terminal" tabIndex={0} aria-label="Reference solution">
              {solution}
            </pre>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setCode(solution);
                setOutcome(null);
                editor.current?.focus();
              }}
            >
              Copy into the editor
            </button>
          </>
        )}
        {solutionError ? (
          <p role="alert" className="text-danger">
            {solutionError}
          </p>
        ) : null}
      </div>
    </section>
  );
}
