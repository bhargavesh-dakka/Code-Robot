"""Every sandbox lab must be solvable and must not start out solved.

The checker runs each lab's solution and starter code through the same core the browser's worker uses
(frontend/public/sandbox/worker.js), so a lab that ships can always be completed.
"""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

from app.content.loader import load_catalog

ROOT = Path(__file__).resolve().parents[2]
CHECKER = ROOT / "scripts" / "check-labs.mjs"
NODE = shutil.which("node")

pytestmark = pytest.mark.skipif(NODE is None, reason="Node.js is needed to run the lab checker")


def run_checker(labs):
    out = subprocess.run(
        [NODE, str(CHECKER)],
        input=json.dumps(labs),
        capture_output=True,
        text=True,
        timeout=120,
        check=True,
    )
    return json.loads(out.stdout)


def sandbox_labs(catalog):
    return [
        {
            "id": lab.id,
            "starter_code": lab.sandbox.starter_code,
            "solution_code": lab.sandbox.solution_code,
            "tests": [t.model_dump() for t in lab.sandbox.tests],
        }
        for lab in catalog.labs.values()
        if lab.sandbox is not None
    ]


@pytest.fixture(scope="module")
def reports():
    catalog = load_catalog(ROOT / "content")
    labs = sandbox_labs(catalog)
    return {r["id"]: r for r in run_checker(labs)}, labs


def test_checker_itself_detects_good_bad_and_endless_code():
    tests = [
        {"name": "a", "expr": "double(2)", "expected": 4},
        {"name": "b", "expr": "double(0)", "expected": 0},
    ]
    report = run_checker(
        [
            {"id": "good", "starter_code": "function double(n) {}", "solution_code": "function double(n) { return n * 2; }", "tests": tests},
            {"id": "wrong", "starter_code": "function double(n) {}", "solution_code": "function double(n) { return n + 2; }", "tests": tests},
            {"id": "loop", "starter_code": "function double(n) {}", "solution_code": "while (true) {}", "tests": tests},
        ]
    )
    by_id = {r["id"]: r for r in report}
    assert by_id["good"]["solution"]["passed"] == 2 and by_id["good"]["starter"]["passed"] == 0
    assert by_id["wrong"]["solution"]["passed"] == 1
    assert by_id["loop"]["solution"]["passed"] == 0 and by_id["loop"]["solution"]["setupError"]


def test_every_solution_passes_all_of_its_tests(reports):
    by_id, labs = reports
    for lab in labs:
        solution = by_id[lab["id"]]["solution"]
        assert solution["setupError"] is None, f"{lab['id']}: {solution['setupError']}"
        assert solution["passed"] == solution["total"] == len(lab["tests"]), f"{lab['id']}: {solution['failures']}"


def test_no_starter_code_is_already_solved(reports):
    by_id, labs = reports
    for lab in labs:
        starter = by_id[lab["id"]]["starter"]
        assert starter["passed"] < starter["total"], f"{lab['id']}: starter already passes every test"
        assert starter["passed"] <= starter["total"] // 2, f"{lab['id']}: starter passes too many tests"


def test_starter_code_runs_without_a_syntax_error(reports):
    by_id, labs = reports
    for lab in labs:
        assert by_id[lab["id"]]["starter"]["setupError"] is None, lab["id"]
