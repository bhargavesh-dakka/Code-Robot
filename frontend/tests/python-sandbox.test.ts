import { afterEach, describe, expect, it, vi } from "vitest";
import { resetPythonSession, runPython, warmPython } from "@/lib/python-sandbox";
import type { WorkerLike } from "@/lib/sandbox";

const tests = [{ name: "a", expr: "1", expected: 1 }];

type Fake = WorkerLike & { terminated: boolean; posted: unknown[] };

function fakeWorker(options: { ready?: boolean; onRun?: (w: Fake, message: { id: number }) => void } = {}) {
  const worker: Fake = {
    terminated: false,
    posted: [],
    onmessage: null,
    onerror: null,
    postMessage(message) {
      worker.posted.push(message);
      options.onRun?.(worker, message as { id: number });
    },
    terminate() {
      worker.terminated = true;
    },
  };
  if (options.ready !== false) queueMicrotask(() => worker.onmessage?.({ data: { type: "ready" } }));
  return worker;
}

const answer = (id: number) => ({ type: "result", id, logs: ["hi"], results: [{ name: "a", passed: true }], error: null });

afterEach(() => resetPythonSession());

describe("runPython", () => {
  it("waits for Python to load, then returns the worker's result", async () => {
    const worker = fakeWorker({ onRun: (w, m) => w.onmessage?.({ data: answer(m.id) }) });
    const onLoading = vi.fn();
    const result = await runPython("code", tests, { factory: () => worker, onLoading });
    expect(result).toEqual({ logs: ["hi"], results: [{ name: "a", passed: true }], error: null, timedOut: false });
    expect(worker.posted[0]).toMatchObject({ type: "run", code: "code", tests });
    expect(onLoading).toHaveBeenCalledOnce();
  });

  it("reuses one worker across runs", async () => {
    const factory = vi.fn(() => fakeWorker({ onRun: (w, m) => w.onmessage?.({ data: answer(m.id) }) }));
    await runPython("a", tests, { factory });
    await runPython("b", tests, { factory });
    expect(factory).toHaveBeenCalledTimes(1);
  });

  it("stops an endless loop, terminates the worker and starts a fresh one", async () => {
    vi.useFakeTimers();
    try {
      const first = fakeWorker();
      const second = fakeWorker();
      const workers = [first, second];
      const factory = vi.fn(() => workers.shift()!);
      const pending = runPython("while True: pass", tests, { timeoutMs: 500, factory });
      await vi.advanceTimersByTimeAsync(500);
      const result = await pending;
      expect(result.timedOut).toBe(true);
      expect(result.error).toMatch(/endless loop/);
      expect(first.terminated).toBe(true);
      expect(factory).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reports a Python runtime that fails to load, and tries again next time", async () => {
    const broken = fakeWorker({ ready: false });
    queueMicrotask(() => broken.onmessage?.({ data: { type: "fatal", message: "wasm blocked" } }));
    const first = await runPython("c", tests, { factory: () => broken });
    expect(first.error).toBe("Could not load Python: wasm blocked");
    expect(broken.terminated).toBe(true);

    const good = fakeWorker({ onRun: (w, m) => w.onmessage?.({ data: answer(m.id) }) });
    const second = await runPython("c", tests, { factory: () => good });
    expect(second.error).toBeNull();
  });

  it("ignores messages for other runs", async () => {
    const worker = fakeWorker({
      onRun: (w, m) => {
        w.onmessage?.({ data: { ...answer(m.id + 50) } });
        w.onmessage?.({ data: "garbage" });
        w.onmessage?.({ data: answer(m.id) });
      },
    });
    const result = await runPython("c", tests, { factory: () => worker });
    expect(result.logs).toEqual(["hi"]);
  });

  it("warmPython starts loading without running anything", () => {
    const factory = vi.fn(() => fakeWorker());
    warmPython(factory);
    warmPython(factory);
    expect(factory).toHaveBeenCalledTimes(1);
  });
});
