import shutil
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.config import Settings
from app.content.loader import ContentError, load_catalog
from app.content.models import Lab
from app.main import create_app

FIXTURES = Path(__file__).parent / "fixtures"

SANDBOX = {
    "task_md": "Write double(n).",
    "starter_code": "function double(n) {}",
    "solution_code": "function double(n) { return n * 2; }",
    "tests": [
        {"name": "two", "expr": "double(2)", "expected": 4},
        {"name": "zero", "expr": "double(0)", "expected": 0},
    ],
}


def lab_dict(**overrides):
    base = {"id": "l", "title": "T", "concept_id": "alpha", "sandbox": SANDBOX}
    return {**base, **overrides}


# ---- schema ---------------------------------------------------------------


def test_sandbox_only_lab_is_valid():
    lab = Lab.model_validate(lab_dict())
    assert lab.steps == [] and lab.sandbox is not None and lab.sandbox.language == "javascript"


def test_lab_needs_steps_or_a_sandbox():
    with pytest.raises(ValidationError, match="at least 1 step or a sandbox"):
        Lab.model_validate({"id": "l", "title": "T", "concept_id": "alpha"})


@pytest.mark.parametrize(
    ("change", "message"),
    [
        ({"tests": SANDBOX["tests"][:1]}, "at least 2 tests"),
        ({"tests": [SANDBOX["tests"][0], {**SANDBOX["tests"][1], "name": "two"}]}, "must be unique"),
        ({"starter_code": "  "}, "starter and solution"),
        ({"solution_code": ""}, "starter and solution"),
        ({"tests": [SANDBOX["tests"][0], {"name": "x", "expr": " ", "expected": 1}]}, "name and an expression"),
        ({"language": "python"}, "javascript"),
    ],
)
def test_invalid_sandboxes_are_rejected(change, message):
    with pytest.raises(ValidationError, match=message):
        Lab.model_validate(lab_dict(sandbox={**SANDBOX, **change}))


def test_loader_accepts_a_sandbox_lab_file(tmp_path):
    root = tmp_path / "c"
    shutil.copytree(FIXTURES / "content_game", root)
    (root / "labs" / "lab-alpha.yaml").write_text(
        "id: lab-alpha\ntitle: Alpha\nconcept_id: alpha\nsandbox:\n"
        "  task_md: Do it\n  starter_code: 'x'\n  solution_code: 'y'\n"
        "  tests:\n    - {name: a, expr: '1', expected: 1}\n    - {name: b, expr: '2', expected: 2}\n",
        encoding="utf-8",
    )
    catalog = load_catalog(root)
    assert catalog.labs["lab-alpha"].steps == []


def test_loader_reports_unknown_sandbox_keys(tmp_path):
    root = tmp_path / "c"
    shutil.copytree(FIXTURES / "content_game", root)
    path = root / "labs" / "lab-alpha.yaml"
    path.write_text(path.read_text(encoding="utf-8").replace("task_md:", "task:"), encoding="utf-8")
    with pytest.raises(ContentError):
        load_catalog(root)


# ---- API ------------------------------------------------------------------


def test_payload_includes_the_sandbox_but_never_the_solution(client):
    response = client.get("/api/labs/lab-alpha")
    assert "solution_code" not in response.text and "n * 2" not in response.text
    body = response.json()
    sandbox = body["sandbox"]
    assert sandbox["language"] == "javascript"
    assert "TODO" in sandbox["starter_code"]
    assert sandbox["tests"][0] == {"name": "doubles a positive number", "expr": "double(21)", "expected": 42}
    assert sandbox["hints"] == ["Use the * operator."]
    assert sandbox["guide"] == [{"title": "Goal", "body_md": "Practice writing a tiny function."}]
    assert body["sandbox_completed"] is False


def test_solution_is_served_from_its_own_endpoint(client):
    body = client.get("/api/labs/lab-alpha/sandbox/solution").json()
    assert "return n * 2" in body["solution_code"]


def test_sandbox_completion_is_remembered_and_idempotent(client):
    first = client.post("/api/labs/lab-alpha/sandbox/complete").json()
    again = client.post("/api/labs/lab-alpha/sandbox/complete").json()
    assert first["sandbox_completed"] is True and again["sandbox_completed"] is True
    assert client.get("/api/labs/lab-alpha").json()["sandbox_completed"] is True
    assert client.get("/api/profile").json()["xp"] == 0  # practice only


def test_sandbox_alone_does_not_finish_a_lab_that_has_steps(client):
    assert client.post("/api/labs/lab-alpha/sandbox/complete").json()["lab_completed"] is False
    assert client.get("/api/profile").json()["badges"] == []


def test_sandbox_only_lab_completes_and_awards_the_badge(tmp_path):
    root = tmp_path / "c"
    shutil.copytree(FIXTURES / "content_game", root)
    (root / "labs" / "lab-alpha.yaml").write_text(
        "id: lab-alpha\ntitle: Alpha\nconcept_id: alpha\nsandbox:\n"
        "  task_md: Do it\n  starter_code: 'x'\n  solution_code: 'y'\n"
        "  tests:\n    - {name: a, expr: '1', expected: 1}\n    - {name: b, expr: '2', expected: 2}\n",
        encoding="utf-8",
    )
    with TestClient(create_app(Settings(content_dir=root, database_url="sqlite://"))) as c:
        body = c.get("/api/labs/lab-alpha").json()
        assert body["steps"] == [] and body["completed_step_ids"] == []
        assert c.post("/api/labs/lab-alpha/steps/s1", json={"answer": 1}).status_code == 404
        assert c.post("/api/labs/lab-alpha/sandbox/complete").json()["lab_completed"] is True
        assert c.get("/api/profile").json()["badges"] == ["lab:lab-alpha"]


def test_labs_without_a_sandbox_have_no_sandbox_endpoints(tmp_path):
    root = tmp_path / "c"
    shutil.copytree(FIXTURES / "content_game", root)
    path = root / "labs" / "lab-alpha.yaml"
    text = path.read_text(encoding="utf-8")
    path.write_text(text[: text.index("sandbox:")], encoding="utf-8")
    with TestClient(create_app(Settings(content_dir=root, database_url="sqlite://"))) as c:
        body = c.get("/api/labs/lab-alpha").json()
        assert body["sandbox"] is None and body["sandbox_completed"] is False
        assert c.get("/api/labs/lab-alpha/sandbox/solution").status_code == 404
        assert c.post("/api/labs/lab-alpha/sandbox/complete").status_code == 404


def test_sandbox_endpoints_follow_the_unlock_rules(tmp_path):
    root = tmp_path / "c"
    shutil.copytree(FIXTURES / "content_game", root)
    lab = root / "labs" / "lab-alpha.yaml"
    lab.write_text(lab.read_text(encoding="utf-8").replace("concept_id: alpha", "concept_id: beta"), encoding="utf-8")
    alpha = root / "concepts" / "alpha.md"
    alpha.write_text(alpha.read_text(encoding="utf-8").replace("lab: lab-alpha", "lab: null"), encoding="utf-8")
    beta = root / "concepts" / "beta.md"
    beta.write_text(
        beta.read_text(encoding="utf-8").replace("difficulty: intermediate", "difficulty: intermediate\nlab: lab-alpha"),
        encoding="utf-8",
    )
    with TestClient(create_app(Settings(content_dir=root, database_url="sqlite://"))) as c:
        assert c.get("/api/labs/lab-alpha/sandbox/solution").status_code == 403
        assert c.post("/api/labs/lab-alpha/sandbox/complete").status_code == 403
        assert c.get("/api/labs/nope/sandbox/solution").status_code == 404
