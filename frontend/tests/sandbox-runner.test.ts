import { describe, expect, it, vi } from "vitest";
import { runSandbox, type WorkerLike } from "@/lib/sandbox";

const tests = [{ name: "a", expr: "1", expected: 1 }];

function fakeWorker(onPost: (worker: WorkerLike, message: { id: number }) => void) {
  const worker: WorkerLike & { terminated: boolean } = {
    terminated: false,
    onmessage: null,
    onerror: null,
    postMessage(message) {
      onPost(worker, message as { id: number });
    },
    terminate() {
      worker.terminated = true;
    },
  };
  return worker;
}

describe("runSandbox", () => {
  it("resolves with the worker's result and always terminates the worker", async () => {
    const worker = fakeWorker((w, message) =>
      w.onmessage?.({ data: { id: message.id, logs: ["hi"], results: [{ name: "a", passed: true }], error: null } }),
    );
    const result = await runSandbox("code", tests, { factory: () => worker });
    expect(result).toEqual({ logs: ["hi"], results: [{ name: "a", passed: true }], error: null, timedOut: false });
    expect(worker.terminated).toBe(true);
  });

  it("sends the code and tests to the worker", async () => {
    const posted: unknown[] = [];
    const worker = fakeWorker((w, message) => {
      posted.push(message);
      w.onmessage?.({ data: { id: message.id, logs: [], results: [], error: null } });
    });
    await runSandbox("my code", tests, { factory: () => worker });
    expect(posted[0]).toMatchObject({ code: "my code", tests });
  });

  it("ignores messages that are malformed or for another run", async () => {
    const worker = fakeWorker((w, message) => {
      w.onmessage?.({ data: "garbage" });
      w.onmessage?.({ data: { id: message.id + 999, logs: [], results: [], error: null } });
      w.onmessage?.({ data: { id: message.id, logs: ["ok"], results: [], error: null } });
    });
    const result = await runSandbox("c", [], { factory: () => worker });
    expect(result.logs).toEqual(["ok"]);
  });

  it("stops a runaway program after the time limit and fails every test", async () => {
    vi.useFakeTimers();
    try {
      const worker = fakeWorker(() => {});
      const pending = runSandbox("while(true){}", tests, { timeoutMs: 500, factory: () => worker });
      await vi.advanceTimersByTimeAsync(500);
      const result = await pending;
      expect(result.timedOut).toBe(true);
      expect(result.error).toMatch(/endless loop/);
      expect(result.results).toEqual([{ name: "a", passed: false, error: result.error }]);
      expect(worker.terminated).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reports a crashing worker", async () => {
    const worker = fakeWorker((w) => w.onerror?.({ message: "boom" }));
    const result = await runSandbox("c", tests, { factory: () => worker });
    expect(result.error).toBe("boom");
    expect(result.timedOut).toBe(false);
  });

  it("reports a worker that cannot start", async () => {
    const result = await runSandbox("c", tests, {
      factory: () => {
        throw new Error("no workers here");
      },
    });
    expect(result.error).toMatch(/Could not start the sandbox: no workers here/);
    expect(result.results[0].passed).toBe(false);
  });

  it("settles only once", async () => {
    const worker = fakeWorker((w, message) => {
      const data = { id: message.id, logs: [], results: [], error: null };
      w.onmessage?.({ data });
      w.onmessage?.({ data: { ...data, logs: ["late"] } });
    });
    const result = await runSandbox("c", [], { factory: () => worker });
    expect(result.logs).toEqual([]);
  });
});
