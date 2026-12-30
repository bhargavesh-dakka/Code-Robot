"""Test runner for Python sandbox labs.

One source of truth, used in two places:
  * in the browser, inside Pyodide (frontend/public/sandbox/python-worker.js), and
  * by scripts/check-python-labs.py with real CPython, which proves every lab's solution passes its tests.

Learner code is exec'd in a fresh namespace. Each test is a Python *expression* evaluated in that namespace
(it may use `await`). Its value must be JSON-like: numbers, strings, booleans, None, lists, tuples, dicts with
string keys. It is compared with the JSON `expected` value: dict key order and 1e-9 float noise are ignored.
"""

import ast
import inspect
import json
import math
import sys
import traceback

MAX_LOG_LINES = 200
MAX_LOG_CHARS = 20000


class _Log:
    """A write-only stdout stand-in that keeps the output small."""

    def __init__(self):
        self.lines = []
        self.chars = 0
        self.truncated = False
        self._pending = ""

    def write(self, text):
        if not isinstance(text, str):
            text = str(text)
        self._pending += text
        while "\n" in self._pending:
            line, self._pending = self._pending.split("\n", 1)
            self._add(line)
        return len(text)

    def flush(self):
        pass

    def finish(self):
        if self._pending:
            self._add(self._pending)
            self._pending = ""

    def _add(self, line):
        if self.truncated:
            return
        if len(self.lines) >= MAX_LOG_LINES or self.chars + len(line) > MAX_LOG_CHARS:
            self.lines.append("... output truncated")
            self.truncated = True
            return
        self.chars += len(line)
        self.lines.append(line)


def _normalize(value):
    try:
        return json.loads(json.dumps(value, allow_nan=False))
    except (TypeError, ValueError) as error:
        raise TypeError(
            "return JSON-like values (numbers, strings, booleans, None, lists, dicts with string keys); "
            f"got {type(value).__name__}"
        ) from error


def _equal(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return isinstance(a, bool) and isinstance(b, bool) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        if isinstance(a, float) and isinstance(b, float) and math.isnan(a) and math.isnan(b):
            return True
        return abs(a - b) <= 1e-9 * max(1, abs(a), abs(b))
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(_equal(x, y) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(_equal(a[k], b[k]) for k in a)
    return type(a) is type(b) and a == b


def _describe(error):
    if isinstance(error, SyntaxError):
        text = f"{type(error).__name__}: {error.msg}"
        return f"{text} (line {error.lineno})" if error.lineno else text
    text = f"{type(error).__name__}: {error}" if str(error) else type(error).__name__
    line = None
    for frame in reversed(traceback.extract_tb(error.__traceback__)):
        if frame.filename == "<learner>":
            line = frame.lineno
            break
    return f"{text} (line {line})" if line else text


def _compile_test(expr):
    return compile(expr, "<test>", "eval", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)


async def run_tests(code, tests):
    """Runs `code`, then each test expression. Returns {logs, results, error} and never raises."""
    log = _Log()
    namespace = {"__name__": "__learner__"}
    setup_error = None
    old_stdout, old_stderr = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = log
    try:
        try:
            exec(compile(code, "<learner>", "exec"), namespace)
        except BaseException as error:  # noqa: BLE001 - learner code may raise anything, including SystemExit
            setup_error = _describe(error)

        results = []
        for test in tests:
            name = test["name"]
            if setup_error is not None:
                results.append({"name": name, "passed": False, "error": setup_error})
                continue
            try:
                value = eval(_compile_test(test["expr"]), namespace)
                if inspect.isawaitable(value):
                    value = await value
                actual = _normalize(value)
                if _equal(actual, test["expected"]):
                    results.append({"name": name, "passed": True})
                else:
                    results.append({"name": name, "passed": False, "actual": actual})
            except BaseException as error:  # noqa: BLE001
                results.append({"name": name, "passed": False, "error": _describe(error)})
    finally:
        sys.stdout, sys.stderr = old_stdout, old_stderr
        log.finish()
    return {"logs": log.lines, "results": results, "error": setup_error}


async def run_tests_json(code, tests_json):
    """Entry point for the browser worker: JSON in, JSON out (no proxies cross the boundary)."""
    return json.dumps(await run_tests(code, json.loads(tests_json)))
