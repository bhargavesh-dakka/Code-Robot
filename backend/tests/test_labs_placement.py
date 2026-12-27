from pathlib import Path

import pytest

from app.content.loader import load_catalog
from app.db.session import make_engine, run_migrations
from app.game.placement import evaluate_placement, select_placement_questions
from test_api_game import ORDER, solve

FIXTURES = Path(__file__).parent / "fixtures"


@pytest.fixture
def game_catalog():
    return load_catalog(FIXTURES / "content_game")


# ---- labs -----------------------------------------------------------------

LAB_ORDER = ["load", "split", "embed"]


def lab_step(client, step_id, value):
    return client.post(f"/api/labs/lab-alpha/steps/{step_id}", json={"answer": value})


def lab_order_answer(client):
    view = client.get("/api/labs/lab-alpha").json()["steps"][0]["question"]
    return [view["items"].index(item) for item in LAB_ORDER]


def test_lab_payload_hides_answers_and_outputs(client):
    text = client.get("/api/labs/lab-alpha").text
    assert "mock_output" not in text and "loaded 3 docs" not in text
    assert "accepted" not in text
    body = client.get("/api/labs/lab-alpha").json()
    assert [s["id"] for s in body["steps"]] == ["s1", "s2"]
    assert body["real_mode"] == {"prompt_template": "Say hello"}
    assert body["completed_step_ids"] == []


def test_correct_step_returns_mock_output(client):
    result = lab_step(client, "s1", lab_order_answer(client)).json()
    assert result == {"correct": True, "mock_output": "loaded 3 docs", "lab_completed": False}
    assert client.get("/api/labs/lab-alpha").json()["completed_step_ids"] == ["s1"]


def test_wrong_step_returns_no_output_and_costs_nothing(client):
    result = lab_step(client, "s2", "decode").json()
    assert result == {"correct": False, "mock_output": None, "lab_completed": False}
    assert client.get("/api/profile").json()["hearts"] == 5


def test_invalid_step_shape_and_unknown_ids(client):
    assert lab_step(client, "s1", "not a list").status_code == 422
    assert lab_step(client, "nope", 1).status_code == 404
    assert client.get("/api/labs/nope").status_code == 404


def test_all_steps_awards_lab_badge_once(client):
    lab_step(client, "s1", lab_order_answer(client))
    done = lab_step(client, "s2", "encode").json()
    # lab-alpha also has a sandbox, which must be finished too.
    assert done["lab_completed"] is False
    assert client.get("/api/profile").json()["badges"] == []
    assert client.post("/api/labs/lab-alpha/sandbox/complete").json()["lab_completed"] is True
    lab_step(client, "s2", "encode")
    client.post("/api/labs/lab-alpha/sandbox/complete")
    assert client.get("/api/profile").json()["badges"] == ["lab:lab-alpha"]


def test_lab_requires_unlocked_concept(tmp_path):
    import shutil

    from fastapi.testclient import TestClient

    from app.config import Settings
    from app.main import create_app

    root = tmp_path / "c"
    shutil.copytree(FIXTURES / "content_game", root)
    lab = root / "labs" / "lab-alpha.yaml"
    lab.write_text(lab.read_text().replace("concept_id: alpha", "concept_id: beta"))
    alpha = root / "concepts" / "alpha.md"
    alpha.write_text(alpha.read_text().replace("lab: lab-alpha", "lab: null"))
    beta = root / "concepts" / "beta.md"
    beta.write_text(beta.read_text().replace("difficulty: intermediate", "difficulty: intermediate\nlab: lab-alpha"))

    with TestClient(create_app(Settings(content_dir=root, database_url="sqlite://"))) as c:
        assert c.get("/api/labs/lab-alpha").status_code == 403
        assert c.post("/api/labs/lab-alpha/steps/s2", json={"answer": "encode"}).status_code == 403


def test_loader_reports_missing_lab_and_orphan_lab(tmp_path):
    import shutil

    from app.content.loader import ContentError

    root = tmp_path / "c"
    shutil.copytree(FIXTURES / "content_game", root)
    (root / "labs" / "lab-alpha.yaml").unlink()
    with pytest.raises(ContentError) as exc:
        load_catalog(root)
    assert exc.value.problems == ["concept 'alpha': unknown lab 'lab-alpha'"]

    shutil.copy(FIXTURES / "content_game" / "labs" / "lab-alpha.yaml", root / "labs" / "lab-alpha.yaml")
    orphan = (root / "labs" / "lab-alpha.yaml").read_text().replace("concept_id: alpha", "concept_id: ghost")
    (root / "labs" / "lab-alpha.yaml").write_text(orphan)
    with pytest.raises(ContentError) as exc:
        load_catalog(root)
    assert exc.value.problems == ["lab 'lab-alpha': unknown concept 'ghost'"]


def test_loader_question_ids_unique_including_lab_steps(tmp_path):
    import shutil

    from app.content.loader import ContentError

    root = tmp_path / "c"
    shutil.copytree(FIXTURES / "content_game", root)
    path = root / "labs" / "lab-alpha.yaml"
    path.write_text(path.read_text().replace("q-lab-1", "q-alpha-1"))
    with pytest.raises(ContentError) as exc:
        load_catalog(root)
    assert len(exc.value.problems) == 1 and "duplicate question id 'q-alpha-1'" in exc.value.problems[0]


# ---- placement ------------------------------------------------------------


def placement_answers(client, *, tiers_correct):
    body = client.get("/api/placement").json()
    values = {"q-alpha-1": 1, "q-beta-1": "thing", "q-beta-2": [["a", "1"], ["b", "2"]]}
    wrong = {"q-alpha-1": 0, "q-beta-1": "nope", "q-beta-2": [["a", "2"], ["b", "1"]]}
    answers = {}
    for q in body["questions"]:
        qid = q["id"]
        if qid in ORDER:
            order = [q["items"].index(i) for i in ORDER[qid]]
            answers[qid] = order if q["tier"] in tiers_correct else list(reversed(order))
        else:
            answers[qid] = values[qid] if q["tier"] in tiers_correct else wrong[qid]
    return body, answers


def test_only_live_world_questions_selected(game_catalog):
    game_catalog.worlds["w1"] = game_catalog.worlds["w1"].model_copy(update={"status": "locked"})
    assert select_placement_questions(game_catalog) == []


def test_selection_is_tiered_deterministic_and_seed_dependent(game_catalog):
    first = select_placement_questions(game_catalog, per_tier=1, seed="a")
    assert first == select_placement_questions(game_catalog, per_tier=1, seed="a")
    assert [t for t, _ in first] == ["beginner", "intermediate"]
    assert {qid for _, qid in select_placement_questions(game_catalog, per_tier=9)} == {
        "q-alpha-1", "q-alpha-2", "q-beta-1", "q-beta-2",
    }


def test_stops_at_first_failed_tier(game_catalog):
    results = {"q-alpha-1": False, "q-alpha-2": False, "q-beta-1": True, "q-beta-2": True}
    assert evaluate_placement(game_catalog, results) == ([], set())


def test_pass_walks_until_tier_without_questions(game_catalog):
    results = {"q-alpha-1": True, "q-alpha-2": True, "q-beta-1": True, "q-beta-2": True}
    assert evaluate_placement(game_catalog, results) == (
        ["beginner", "intermediate"], {"alpha", "beta"},
    )
    partial = {**results, "q-beta-1": False}
    assert evaluate_placement(game_catalog, partial) == (["beginner"], {"alpha"})


def test_passing_marks_concepts_complete_without_xp(client):
    body, answers = placement_answers(client, tiers_correct={"beginner", "intermediate"})
    assert body["taken"] is False
    assert all("correct" not in q and "accepted" not in q for q in body["questions"])
    result = client.post("/api/placement", json={"answers": answers}).json()
    assert result["passed_tiers"] == ["beginner", "intermediate"]
    assert result["completed_concept_ids"] == ["alpha", "beta"]
    assert client.get("/api/profile").json()["xp"] == 0
    states = {c["id"]: c["state"] for w in client.get("/api/worlds").json() for c in w["concepts"]}
    assert states == {"alpha": "completed", "beta": "completed"}


def test_second_attempt_409(client):
    _, answers = placement_answers(client, tiers_correct={"beginner"})
    assert client.post("/api/placement", json={"answers": answers}).status_code == 200
    assert client.post("/api/placement", json={"answers": answers}).status_code == 409
    assert client.get("/api/placement").json()["taken"] is True


def test_never_uncompletes_existing_progress(client):
    solve(client, "alpha")
    _, answers = placement_answers(client, tiers_correct=set())
    result = client.post("/api/placement", json={"answers": answers}).json()
    assert result["completed_concept_ids"] == []
    states = {c["id"]: c["state"] for w in client.get("/api/worlds").json() for c in w["concepts"]}
    assert states["alpha"] == "completed"


def test_placement_rejects_foreign_question_ids(client):
    assert client.post("/api/placement", json={"answers": {"q-ghost": 1}}).status_code == 422
    assert client.get("/api/placement").json()["taken"] is False


def test_migrations_include_placement_table():
    from sqlalchemy import inspect

    engine = make_engine("sqlite://")
    try:
        run_migrations(engine)
        assert "placement_attempts" in inspect(engine).get_table_names()
    finally:
        engine.dispose()
