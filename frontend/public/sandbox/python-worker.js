/*
 * Python sandbox worker (module worker).
 *
 * Loads Pyodide (CPython compiled to WebAssembly) from our own origin, then runs learner-written Python away from
 * the page: no DOM, no cookies, and (via the Content-Security-Policy header set for this file in next.config.ts)
 * no requests to any other origin. The page enforces a time limit by terminating this worker.
 *
 * The test runner itself is py_runner.py, shared with the CPython lab checker (scripts/check-python-labs.py).
 */
import { loadPyodide } from "./pyodide/pyodide.mjs";

async function start() {
  const pyodide = await loadPyodide({ indexURL: new URL("./pyodide/", import.meta.url).href });
  const runner = await (await fetch(new URL("./py_runner.py", import.meta.url))).text();
  pyodide.runPython(runner);
  const runTestsJson = pyodide.globals.get("run_tests_json");

  // Defence in depth: the CSP header already limits requests to our own origin, but also remove the APIs
  // (Python's `js.fetch` and `pyodide.http` go through these globals).
  for (const name of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "indexedDB", "caches", "Worker", "SharedWorker", "BroadcastChannel"]) {
    try {
      delete self[name];
      Object.defineProperty(self, name, { value: undefined, configurable: false, writable: false });
    } catch {
      /* not removable in this browser; the CSP still applies */
    }
  }

  self.onmessage = async (event) => {
    const data = event.data || {};
    if (data.type !== "run") return;
    try {
      const out = JSON.parse(await runTestsJson(String(data.code), JSON.stringify(data.tests || [])));
      self.postMessage({ type: "result", id: data.id, logs: out.logs, results: out.results, error: out.error });
    } catch (error) {
      self.postMessage({ type: "result", id: data.id, logs: [], results: [], error: String((error && error.message) || error) });
    }
  };
  self.postMessage({ type: "ready" });
}

start().catch((error) => {
  self.postMessage({ type: "fatal", message: String((error && error.message) || error) });
});
