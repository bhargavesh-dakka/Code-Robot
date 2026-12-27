import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";

type Outcome = { name: string; passed: boolean; actual?: unknown; error?: string };
type Core = {
  runTests: (code: string, tests: { name: string; expr: string; expected: unknown }[]) => {
    logs: string[];
    results: Outcome[];
    error: string | null;
  };
  deepEqual: (a: unknown, b: unknown) => boolean;
};

// The worker file is a plain script that also exports its core when loaded by Node.
const { runTests, deepEqual } = createRequire(import.meta.url)("../public/sandbox/worker.js") as Core;

const DOUBLE = "function double(n) { return n * 2; }";

describe("sandbox core: runTests", () => {
  it("passes when the learner's function returns the expected values", () => {
    const out = runTests(DOUBLE, [
      { name: "two", expr: "double(2)", expected: 4 },
      { name: "zero", expr: "double(0)", expected: 0 },
    ]);
    expect(out.error).toBeNull();
    expect(out.results).toEqual([
      { name: "two", passed: true },
      { name: "zero", passed: true },
    ]);
  });

  it("reports the actual value when a test fails", () => {
    const out = runTests("function double(n) { return n + 2; }", [
      { name: "ten", expr: "double(10)", expected: 20 },
    ]);
    expect(out.results[0]).toEqual({ name: "ten", passed: false, actual: 12 });
  });

  it("captures console output, formatting objects as JSON", () => {
    const out = runTests('console.log("hi", {a: 1}, [1, 2]); console.error("bad");', []);
    expect(out.logs).toEqual(['hi {"a":1} [1,2]', "error: bad"]);
  });

  it("reports a syntax error against every test instead of throwing", () => {
    const out = runTests("function double(n { return n; }", [
      { name: "a", expr: "double(1)", expected: 1 },
      { name: "b", expr: "double(2)", expected: 2 },
    ]);
    expect(out.error).toMatch(/SyntaxError/);
    expect(out.results.every((r) => !r.passed && r.error?.includes("SyntaxError"))).toBe(true);
  });

  it("reports a runtime error in the learner's code against the failing test only", () => {
    const out = runTests("function f(x) { return x.missing.deep; }", [
      { name: "boom", expr: "f({})", expected: 1 },
      { name: "fine", expr: "1 + 1", expected: 2 },
    ]);
    expect(out.results[0].error).toMatch(/TypeError/);
    expect(out.results[1].passed).toBe(true);
  });

  it("reports an error thrown while the learner's top-level code runs", () => {
    const out = runTests("throw new Error('nope');", [{ name: "a", expr: "1", expected: 1 }]);
    expect(out.error).toBe("Error: nope");
    expect(out.results[0].passed).toBe(false);
  });

  it("fails a test whose expression references a function the learner never defined", () => {
    const out = runTests("const x = 1;", [{ name: "missing", expr: "double(2)", expected: 4 }]);
    expect(out.results[0].error).toMatch(/ReferenceError/);
  });

  it("lets tests use top-level const, let and arrow functions", () => {
    const out = runTests("const sq = (n) => n * n; let total = sq(3);", [
      { name: "sq", expr: "sq(4)", expected: 16 },
      { name: "total", expr: "total", expected: 9 },
    ]);
    expect(out.results.every((r) => r.passed)).toBe(true);
  });

  it("does not support async results, with a clear message", () => {
    const out = runTests("async function f() { return 1; }", [{ name: "a", expr: "f()", expected: 1 }]);
    expect(out.results[0].error).toMatch(/Async/);
  });

  it("truncates runaway console output", () => {
    const out = runTests("for (let i = 0; i < 5000; i++) console.log('line ' + i);", []);
    expect(out.logs.length).toBeLessThanOrEqual(201);
    expect(out.logs[out.logs.length - 1]).toBe("... output truncated");
  });

  it("treats a returned undefined as different from null", () => {
    const out = runTests("function f() {}", [{ name: "u", expr: "f()", expected: null }]);
    expect(out.results[0].passed).toBe(false);
  });
});

describe("sandbox core: deepEqual", () => {
  it("ignores object key order and tolerates float rounding", () => {
    expect(deepEqual({ a: 1, b: [1, 2] }, { b: [1, 2], a: 1 })).toBe(true);
    expect(deepEqual(0.1 + 0.2, 0.3)).toBe(true);
    expect(deepEqual(1, 1.001)).toBe(false);
  });

  it("distinguishes arrays from objects and lengths", () => {
    expect(deepEqual([], {})).toBe(false);
    expect(deepEqual([1, 2], [1, 2, 3])).toBe(false);
    expect(deepEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(deepEqual(NaN, NaN)).toBe(true);
  });
});
