"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PROVIDERS, PROVIDER_IDS, runRealMode, type ProviderId } from "@/lib/realMode";

export function RealModePanel({ promptTemplate }: { promptTemplate: string }) {
  const id = useId();
  const [enabled, setEnabled] = useState(false);
  const [provider, setProvider] = useState<ProviderId>("groq");
  const [model, setModel] = useState(PROVIDERS.groq.defaultModel);
  const [apiKey, setApiKey] = useState("");
  const [prompt, setPrompt] = useState(promptTemplate);
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  const canRun = apiKey.trim() !== "" && prompt.trim() !== "" && model.trim() !== "" && !running;

  function chooseProvider(next: ProviderId) {
    setProvider(next);
    setModel(PROVIDERS[next].defaultModel);
  }

  function toggle(on: boolean) {
    setEnabled(on);
    if (!on) {
      controller.current?.abort();
      setApiKey("");
      setOutput(null);
      setError(null);
      setStatus("");
    }
  }

  async function run() {
    if (!canRun) return;
    const abort = new AbortController();
    controller.current = abort;
    setRunning(true);
    setOutput(null);
    setError(null);
    setStatus(`Sending your prompt to ${PROVIDERS[provider].label}...`);
    try {
      const text = await runRealMode(provider, apiKey.trim(), model.trim(), prompt, abort.signal);
      if (abort.signal.aborted) return;
      setOutput(text);
      setStatus("Response received.");
    } catch (err) {
      if (abort.signal.aborted) {
        setStatus("Request cancelled.");
      } else {
        const message = err instanceof Error ? err.message : "Something went wrong.";
        setError(message);
        setStatus("The request failed.");
      }
    } finally {
      if (controller.current === abort) {
        controller.current = null;
        setRunning(false);
      }
    }
  }

  function cancel() {
    controller.current?.abort();
    controller.current = null;
    setRunning(false);
    setStatus("Request cancelled.");
  }

  return (
    <section className="panel space-y-4" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>Real mode (optional)</h2>
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => toggle(event.target.checked)}
          className="mt-2 h-4 w-4 accent-[#39ff14]"
        />
        <span>Run this lab against a real model using my own API key. The simulated lab stays available.</span>
      </label>

      {enabled ? (
        <div className="space-y-4">
          <p className="border-2 border-magenta p-3" data-testid="real-mode-notice">
            Your API key goes only to the provider you choose, straight from your browser. It is
            never sent to or stored by this site, and it is forgotten when you leave or reload this
            page. Requests may use your provider quota or cost money.
          </p>

          <div className="flex flex-wrap gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-provider`} className="font-bold">
                Provider
              </label>
              <select
                id={`${id}-provider`}
                className="field"
                value={provider}
                onChange={(event) => chooseProvider(event.target.value as ProviderId)}
              >
                {PROVIDER_IDS.map((pid) => (
                  <option key={pid} value={pid}>
                    {PROVIDERS[pid].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-model`} className="font-bold">
                Model
              </label>
              <input
                id={`${id}-model`}
                type="text"
                className="field"
                value={model}
                spellCheck={false}
                autoComplete="off"
                onChange={(event) => setModel(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-key`} className="font-bold">
                API key
              </label>
              <input
                id={`${id}-key`}
                type="password"
                className="field"
                value={apiKey}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => setApiKey(event.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-prompt`} className="font-bold">
              Prompt
            </label>
            <textarea
              id={`${id}-prompt`}
              className="field min-h-28 w-full"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn" disabled={!canRun} onClick={run}>
              {running ? "Running..." : "Run with real model"}
            </button>
            {running ? (
              <button type="button" className="btn btn-secondary" onClick={cancel}>
                Cancel
              </button>
            ) : null}
          </div>

          <p role="status" aria-live="polite" className="text-muted">
            {status}
          </p>
          {error ? (
            <p role="alert" className="font-bold text-danger">
              <span aria-hidden="true">✖ </span>
              {error}
            </p>
          ) : null}
          {output !== null ? (
            <section aria-label="Model output" data-testid="real-mode-output">
              <pre className="terminal">
                <span aria-hidden="true">$ model{"\n"}</span>
                {output}
              </pre>
            </section>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
