/*
 * Sandbox worker for hands-on labs.
 *
 * Runs learner-written JavaScript inside a dedicated Web Worker, away from the page: no DOM, no cookies,
 * and (via the Content-Security-Policy header set for this file in next.config.ts) no network access.
 * The page enforces a time limit by terminating the worker, which also stops infinite loops.
 *
 * The core (runTests) is plain JavaScript so it can also be exercised from Node, for the lab checker.
 */
(function (root) {
  "use strict";

  var MAX_LOG_LINES = 200;
  var MAX_LOG_CHARS = 20000;

  function normalize(value) {
    if (value === undefined) return undefined;
    try {
      var json = JSON.stringify(value);
      return json === undefined ? undefined : JSON.parse(json);
    } catch {
      return String(value);
    }
  }

  function deepEqual(a, b) {
    if (typeof a === "number" && typeof b === "number") {
      if (Number.isNaN(a) && Number.isNaN(b)) return true;
      return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
    }
    if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return a === b;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) {
      if (a.length !== b.length) return false;
      for (var i = 0; i < a.length; i++) if (!deepEqual(a[i], b[i])) return false;
      return true;
    }
    var keysA = Object.keys(a).sort();
    var keysB = Object.keys(b).sort();
    if (keysA.length !== keysB.length) return false;
    for (var k = 0; k < keysA.length; k++) {
      if (keysA[k] !== keysB[k] || !deepEqual(a[keysA[k]], b[keysB[k]])) return false;
    }
    return true;
  }

  function format(value) {
    if (typeof value === "string") return value;
    if (value === undefined) return "undefined";
    if (typeof value === "function") return "[function " + (value.name || "anonymous") + "]";
    try {
      var json = JSON.stringify(value);
      return json === undefined ? String(value) : json;
    } catch {
      return String(value);
    }
  }

  function describe(error) {
    if (error && typeof error === "object" && "message" in error) {
      return (error.name ? error.name + ": " : "") + error.message;
    }
    return String(error);
  }

  function makeConsole(logs) {
    var chars = 0;
    function write(prefix) {
      return function () {
        var line = prefix + Array.prototype.map.call(arguments, format).join(" ");
        if (logs.length >= MAX_LOG_LINES || chars + line.length > MAX_LOG_CHARS) {
          if (logs[logs.length - 1] !== "... output truncated") logs.push("... output truncated");
          return;
        }
        chars += line.length;
        logs.push(line);
      };
    }
    return { log: write(""), info: write(""), debug: write(""), warn: write("warning: "), error: write("error: ") };
  }

  /**
   * Runs `code`, then evaluates each test expression in the same scope so it can call the learner's functions.
   * Returns { logs, results: [{ name, passed, actual?, error? }], error } and never throws.
   */
  function runTests(code, tests) {
    var logs = [];
    var specs = tests || [];
    var thunks = null;
    var setupError = null;
    try {
      var body =
        String(code) +
        "\n;return [" +
        specs
          .map(function (t) {
            return "function () { return (\n" + t.expr + "\n); }";
          })
          .join(",") +
        "];";
      thunks = new Function("console", body)(makeConsole(logs));
    } catch (e) {
      setupError = describe(e);
    }

    var results = specs.map(function (t, index) {
      if (setupError !== null) return { name: t.name, passed: false, error: setupError };
      try {
        var raw = thunks[index]();
        if (raw && typeof raw.then === "function") {
          return { name: t.name, passed: false, error: "Async results are not supported in this sandbox." };
        }
        var actual = normalize(raw);
        var passed = deepEqual(actual, normalize(t.expected));
        return passed ? { name: t.name, passed: true } : { name: t.name, passed: false, actual: actual };
      } catch (e) {
        return { name: t.name, passed: false, error: describe(e) };
      }
    });

    return { logs: logs, results: results, error: setupError };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { runTests: runTests, deepEqual: deepEqual, normalize: normalize };
    return;
  }

  // Worker glue. Defence in depth: the CSP header already blocks network access, but also remove the APIs.
  if (typeof importScripts === "function") {
    ["fetch", "XMLHttpRequest", "WebSocket", "EventSource", "importScripts", "indexedDB", "caches", "Worker", "SharedWorker", "BroadcastChannel"].forEach(
      function (name) {
        try {
          delete root[name];
          Object.defineProperty(root, name, { value: undefined, configurable: false, writable: false });
        } catch {
          /* not removable in this browser; the CSP still applies */
        }
      },
    );
    var post = root.postMessage.bind(root);
    root.onmessage = function (event) {
      var data = event.data || {};
      var out = runTests(data.code, data.tests);
      post({ id: data.id, logs: out.logs, results: out.results, error: out.error });
    };
  }
})(typeof self !== "undefined" ? self : this);
