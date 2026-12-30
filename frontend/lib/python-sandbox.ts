import type { SandboxRunResult, SandboxTestSpec, WorkerLike } from "./sandbox";

export const PYTHON_WORKER_URL = "/sandbox/python-worker.js";
export const PYTHON_RUN_TIMEOUT_MS = 5000;
export const PYTHON_LOAD_TIMEOUT_MS = 90_000;

export type PythonWorkerFactory = () => WorkerLike;

const defaultFactory: PythonWorkerFactory = () =>
  new Worker(PYTHON_WORKER_URL, { type: "module" }) as unknown as WorkerLike;

interface Session {
  worker: WorkerLike;
  ready: Promise<void>;
  isReady: boolean;
}

let session: Session | null = null;
let counter = 0;

function startSession(factory: PythonWorkerFactory, loadTimeoutMs: number): Session {
  const worker = factory();
  const current: Session = { worker, isReady: false, ready: Promise.resolve() };
  current.ready = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Python took too long to load.")), loadTimeoutMs);
    worker.onmessage = (event) => {
      const data = event.data as { type?: string; message?: string } | null;
      if (data?.type === "ready") {
        clearTimeout(timer);
        current.isReady = true;
        resolve();
      } else if (data?.type === "fatal") {
        clearTimeout(timer);
        reject(new Error(data.message || "Python failed to start."));
      }
    };
    worker.onerror = (event) => {
      clearTimeout(timer);
      reject(new Error(event.message || "The Python worker could not be loaded."));
    };
  });
  // A failed load is reported by the run that awaits it; this keeps a pre-warm failure from being unhandled.
  current.ready.catch(() => undefined);
  return current;
}

function dropSession() {
  session?.worker.terminate();
  session = null;
}

/** Starts loading Python in the background so the first Run is quick. Safe to call repeatedly. */
export function warmPython(factory: PythonWorkerFactory = defaultFactory, loadTimeoutMs = PYTHON_LOAD_TIMEOUT_MS) {
  if (session) return;
  try {
    session = startSession(factory, loadTimeoutMs);
  } catch {
    session = null;
  }
}

interface PythonResultMessage {
  type: "result";
  id: number;
  logs: string[];
  results: SandboxRunResult["results"];
  error: string | null;
}

function isResult(value: unknown): value is PythonResultMessage {
  const v = value as Record<string, unknown> | null;
  return (
    !!v && v.type === "result" && typeof v.id === "number" && Array.isArray(v.logs) && Array.isArray(v.results)
  );
}

/**
 * Runs learner Python in a long-lived worker (loading Pyodide takes a few seconds, so the worker is reused; every
 * run still gets a fresh namespace inside Python). If a run exceeds the time limit the worker is terminated and a
 * new one starts loading in the background.
 */
export async function runPython(
  code: string,
  tests: SandboxTestSpec[],
  options: {
    timeoutMs?: number;
    loadTimeoutMs?: number;
    factory?: PythonWorkerFactory;
    onLoading?: () => void;
  } = {},
): Promise<SandboxRunResult> {
  const timeoutMs = options.timeoutMs ?? PYTHON_RUN_TIMEOUT_MS;
  const factory = options.factory ?? defaultFactory;
  const failAll = (message: string, timedOut: boolean): SandboxRunResult => ({
    logs: [],
    results: tests.map((t) => ({ name: t.name, passed: false, error: message })),
    error: message,
    timedOut,
  });

  if (!session) warmPython(factory, options.loadTimeoutMs);
  const current = session;
  if (!current) return failAll("Could not start the Python sandbox in this browser.", false);
  if (!current.isReady) options.onLoading?.();
  try {
    await current.ready;
  } catch (error) {
    if (session === current) dropSession();
    return failAll(`Could not load Python: ${error instanceof Error ? error.message : String(error)}`, false);
  }

  const id = ++counter;
  return new Promise<SandboxRunResult>((resolve) => {
    let settled = false;
    const finish = (result: SandboxRunResult, restart: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (restart) {
        if (session === current) dropSession();
        else current.worker.terminate();
        warmPython(factory, options.loadTimeoutMs);
      }
      resolve(result);
    };
    const timer = setTimeout(
      () => finish(failAll(`Stopped after ${timeoutMs / 1000}s: your code may contain an endless loop.`, true), true),
      timeoutMs,
    );
    current.worker.onmessage = (event) => {
      if (isResult(event.data) && event.data.id === id) {
        finish({ logs: event.data.logs, results: event.data.results, error: event.data.error, timedOut: false }, false);
      }
    };
    current.worker.onerror = (event) => finish(failAll(event.message || "The Python sandbox crashed.", false), true);
    current.worker.postMessage({ type: "run", id, code, tests });
  });
}

/** For tests: forget the shared worker. */
export function resetPythonSession() {
  dropSession();
}
