export interface SandboxTestSpec {
  name: string;
  expr: string;
  expected: unknown;
}

export interface TestOutcome {
  name: string;
  passed: boolean;
  actual?: unknown;
  error?: string;
}

export interface SandboxRunResult {
  logs: string[];
  results: TestOutcome[];
  error: string | null;
  timedOut: boolean;
}

export const SANDBOX_WORKER_URL = "/sandbox/worker.js";
export const DEFAULT_TIMEOUT_MS = 2000;

/** Minimal Worker surface we rely on, so tests can supply a fake. */
export interface WorkerLike {
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: { message?: string }) => void) | null;
  postMessage(message: unknown): void;
  terminate(): void;
}

export type WorkerFactory = () => WorkerLike;

const defaultFactory: WorkerFactory = () => new Worker(SANDBOX_WORKER_URL) as unknown as WorkerLike;

let counter = 0;

function isResult(value: unknown): value is { id: number; logs: string[]; results: TestOutcome[]; error: string | null } {
  const v = value as Record<string, unknown> | null;
  return (
    !!v &&
    typeof v.id === "number" &&
    Array.isArray(v.logs) &&
    Array.isArray(v.results) &&
    (typeof v.error === "string" || v.error === null)
  );
}

/**
 * Runs learner code in a fresh worker. A new worker per run means no state leaks between runs, and
 * terminating it on timeout stops runaway loops without freezing the page.
 */
export function runSandbox(
  code: string,
  tests: SandboxTestSpec[],
  options: { timeoutMs?: number; factory?: WorkerFactory } = {},
): Promise<SandboxRunResult> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const factory = options.factory ?? defaultFactory;
  const id = ++counter;

  return new Promise((resolve) => {
    let worker: WorkerLike;
    try {
      worker = factory();
    } catch (error) {
      resolve({
        logs: [],
        results: tests.map((t) => ({ name: t.name, passed: false })),
        error: `Could not start the sandbox: ${error instanceof Error ? error.message : String(error)}`,
        timedOut: false,
      });
      return;
    }

    let settled = false;
    const finish = (result: SandboxRunResult) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };

    const failAll = (message: string, timedOut: boolean): SandboxRunResult => ({
      logs: [],
      results: tests.map((t) => ({ name: t.name, passed: false, error: message })),
      error: message,
      timedOut,
    });

    const timer = setTimeout(
      () => finish(failAll(`Stopped after ${timeoutMs / 1000}s: your code may contain an endless loop.`, true)),
      timeoutMs,
    );

    worker.onmessage = (event) => {
      if (isResult(event.data) && event.data.id === id) {
        finish({ logs: event.data.logs, results: event.data.results, error: event.data.error, timedOut: false });
      }
    };
    worker.onerror = (event) => finish(failAll(event.message || "The sandbox crashed.", false));
    worker.postMessage({ id, code, tests });
  });
}
