// Checks sandbox labs with the same core the browser's worker uses.
// stdin : JSON array of { id, starter_code, solution_code, tests: [{ name, expr, expected }] }
// stdout: JSON array of { id, solution: { passed, total, failures }, starter: { passed, total } }
// Learner-style code runs in a vm context with a hard time limit, so an endless loop cannot hang the check.
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const workerSource = readFileSync(path.join(here, "..", "frontend", "public", "sandbox", "worker.js"), "utf8");

function summarize(run) {
  return {
    passed: run.results.filter((r) => r.passed).length,
    total: run.results.length,
    failures: run.results
      .filter((r) => !r.passed)
      .map((r) => ({ name: r.name, error: r.error ?? null, actual: r.actual === undefined ? null : r.actual })),
    setupError: run.error,
  };
}

function check(code, tests) {
  const context = vm.createContext({ module: { exports: {} } });
  vm.runInContext(workerSource, context);
  context.__code = code;
  context.__tests = tests;
  try {
    const run = vm.runInContext("module.exports.runTests(__code, __tests)", context, { timeout: 3000 });
    return summarize(run);
  } catch (error) {
    return { passed: 0, total: tests.length, failures: [], setupError: String(error) };
  }
}

const labs = JSON.parse(readFileSync(0, "utf8"));
const report = labs.map((lab) => ({
  id: lab.id,
  solution: check(lab.solution_code, lab.tests),
  starter: check(lab.starter_code, lab.tests),
}));
process.stdout.write(JSON.stringify(report));
