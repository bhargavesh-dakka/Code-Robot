"""Checks Python sandbox labs with the same runner the browser uses (frontend/public/sandbox/py_runner.py).

stdin : JSON array of { id, starter_code, solution_code, tests: [{ name, expr, expected }] }
stdout: JSON array of { id, solution: { passed, total, failures, setupError }, starter: { ... } }
Each run happens in its own child process with a hard time limit, so an endless loop cannot hang the check.
"""

import asyncio
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

RUNNER = Path(__file__).resolve().parents[1] / "frontend" / "public" / "sandbox" / "py_runner.py"
TIMEOUT_SECONDS = 20


def child():
    spec = importlib.util.spec_from_file_location("py_runner", RUNNER)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    payload = json.load(sys.stdin)
    out = asyncio.run(module.run_tests(payload["code"], payload["tests"]))
    sys.stdout.write(json.dumps(out))


def summarize(run):
    return {
        "passed": sum(1 for r in run["results"] if r["passed"]),
        "total": len(run["results"]),
        "failures": [
            {"name": r["name"], "error": r.get("error"), "actual": r.get("actual")}
            for r in run["results"]
            if not r["passed"]
        ],
        "setupError": run["error"],
    }


def check(code, tests):
    try:
        done = subprocess.run(
            [sys.executable, "-I", str(Path(__file__).resolve()), "--child"],
            input=json.dumps({"code": code, "tests": tests}),
            capture_output=True,
            text=True,
            timeout=TIMEOUT_SECONDS,
        )
        if done.returncode != 0:
            return {"passed": 0, "total": len(tests), "failures": [], "setupError": done.stderr[-500:] or "crashed"}
        return summarize(json.loads(done.stdout))
    except subprocess.TimeoutExpired:
        return {"passed": 0, "total": len(tests), "failures": [], "setupError": f"timed out after {TIMEOUT_SECONDS}s"}


def lab_from_file(path):
    import yaml  # only needed for the convenience mode below

    data = yaml.safe_load(Path(path).read_text(encoding="utf-8"))
    sandbox = data["sandbox"]
    return {
        "id": data["id"],
        "starter_code": sandbox["starter_code"],
        "solution_code": sandbox["solution_code"],
        "tests": sandbox["tests"],
    }


def main():
    if "--lab" in sys.argv:
        # Author mode: python scripts/check-python-labs.py --lab content/labs/foo-lab.yaml [...]  (prints a summary)
        paths = sys.argv[sys.argv.index("--lab") + 1 :]
        failed = False
        for path in paths:
            lab = lab_from_file(path)
            solution = check(lab["solution_code"], lab["tests"])
            starter = check(lab["starter_code"], lab["tests"])
            ok = (
                solution["setupError"] is None
                and solution["passed"] == solution["total"]
                and starter["setupError"] is None
                and starter["passed"] <= starter["total"] // 2
            )
            failed = failed or not ok
            print(f"{'OK  ' if ok else 'FAIL'} {lab['id']}: solution {solution['passed']}/{solution['total']}, starter {starter['passed']}/{starter['total']}")
            if solution["setupError"]:
                print(f"     solution error: {solution['setupError']}")
            for failure in solution["failures"]:
                print(f"     solution fails '{failure['name']}': error={failure['error']} actual={failure['actual']}")
            if starter["setupError"]:
                print(f"     starter error: {starter['setupError']}")
        sys.exit(1 if failed else 0)
    labs = json.load(sys.stdin)
    report = [
        {
            "id": lab["id"],
            "solution": check(lab["solution_code"], lab["tests"]),
            "starter": check(lab["starter_code"], lab["tests"]),
        }
        for lab in labs
    ]
    sys.stdout.write(json.dumps(report))


if __name__ == "__main__":
    child() if "--child" in sys.argv else main()
