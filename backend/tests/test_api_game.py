import pytest
from fastapi.testclient import TestClient

from app.game.rules import BOSS_XP, MAX_HEARTS, XP_FIRST_TRY

CORRECT = {
    "q-alpha-1": 1,
    "q-beta-1": "thing",
    "q-beta-2": [["a", "1"], ["b", "2"]],
}
ORDER = {"q-alpha-2": ["first", "second", "third"]}
WRONG = {
    "q-alpha-1": 0,
    "q-alpha-2": [0, 1, 2],
    "q-beta-1": "nothing",
    "q-beta-2": [["a", "2"], ["b", "1"]],
}


def correct_answer(client: TestClient, concept_id: str, question_id: str):
    if question_id in CORRECT:
        return CORRECT[question_id]
    view = next(
        q for q in client.get(f"/api/concepts/{concept_id}").json()["questions"] if q["id"] == question_id
    )
    return [view["items"].index(item) for item in ORDER[question_id]]


def answer(client, concept_id, question_id, value):
    return client.post(
        f"/api/concepts/{concept_id}/answer", json={"question_id": question_id, "answer": value}
    )


def solve(client, concept_id):
    questions = client.get(f"/api/concepts/{concept_id}").json()["questions"]
    result = None
    for q in questions:
        result = answer(client, concept_id, q["id"], correct_answer(client, concept_id, q["id"]))
        assert result.status_code == 200 and result.json()["correct"]
    return result.json()


def world_one(client):
    return next(w for w in client.get("/api/worlds").json() if w["id"] == "w1")


def lose_all_hearts(client):
    for _ in range(MAX_HEARTS):
        answer(client, "alpha", "q-alpha-1", 0)


def test_worlds_lists_all_with_locked_stubs(client):
    worlds = client.get("/api/worlds").json()
    assert [w["id"] for w in worlds] == ["w1", "w2"]
    w2 = worlds[1]
    assert w2["status"] == "locked"
    assert w2["concept_names"] == ["Delta", "Epsilon"]
    assert w2["concepts"] == []
    states = {c["id"]: c["state"] for c in worlds[0]["concepts"]}
    assert states == {"alpha": "available", "beta": "locked"}


def test_concept_payload_has_no_answers(client):
    body = client.get("/api/concepts/alpha").json()
    assert body["title"] == "Alpha"
    assert body["last_verified"] == "2026-01-01"
    assert body["sources"][0]["url"] == "https://example.com/spec"
    text = str(body["questions"])
    assert "correct" not in text and "accepted" not in text
    assert body["solved_question_ids"] == []


def test_unknown_concept_404_and_locked_concept_403(client):
    assert client.get("/api/concepts/nope").status_code == 404
    assert client.get("/api/concepts/beta").status_code == 403
    assert answer(client, "beta", "q-beta-1", "thing").status_code == 403


def test_wrong_answer_loses_heart(client):
    body = answer(client, "alpha", "q-alpha-1", 0).json()
    assert body["correct"] is False
    assert body["hearts"] == MAX_HEARTS - 1
    assert client.get("/api/profile").json()["hearts"] == MAX_HEARTS - 1


@pytest.mark.parametrize("value", ["1", [0, 1], None, True])
def test_invalid_shape_422_no_heart_lost(client, value):
    assert answer(client, "alpha", "q-alpha-1", value).status_code == 422
    assert client.get("/api/profile").json()["hearts"] == MAX_HEARTS


def test_unknown_question_404(client):
    assert answer(client, "alpha", "q-ghost", 0).status_code == 404
    assert answer(client, "alpha", "q-beta-1", "thing").status_code == 404


def test_zero_hearts_blocks_answers_409(client):
    lose_all_hearts(client)
    blocked = answer(client, "alpha", "q-alpha-1", 1)
    assert blocked.status_code == 409
    assert blocked.json()["detail"] == "out_of_hearts"
    assert client.get("/api/profile").json()["xp"] == 0


def test_double_submit_no_extra_xp(client):
    first = answer(client, "alpha", "q-alpha-1", 1).json()
    assert first["xp_gained"] == XP_FIRST_TRY
    again = answer(client, "alpha", "q-alpha-1", 1).json()
    assert again["xp_gained"] == 0
    assert client.get("/api/profile").json()["xp"] == XP_FIRST_TRY


def test_wrong_answer_on_solved_question_is_free_even_at_zero_hearts(client):
    answer(client, "alpha", "q-alpha-1", 1)
    for _ in range(MAX_HEARTS):
        answer(client, "alpha", "q-alpha-2", [0, 1, 2])
    assert client.get("/api/profile").json()["hearts"] == 0
    free = answer(client, "alpha", "q-alpha-1", 0)
    assert free.status_code == 200 and free.json()["xp_gained"] == 0


def test_completing_concept_unlocks_next(client):
    result = solve(client, "alpha")
    assert result["concept_completed"] is True
    states = {c["id"]: c["state"] for c in world_one(client)["concepts"]}
    assert states == {"alpha": "completed", "beta": "available"}
    assert client.get("/api/concepts/beta").status_code == 200


def test_boss_requires_all_concepts_completed(client):
    assert client.get("/api/worlds/w1/boss").status_code == 403
    solve(client, "alpha")
    assert client.get("/api/worlds/w1/boss").status_code == 403
    assert client.get("/api/worlds/nope/boss").status_code == 404
    assert client.get("/api/worlds/w2/boss").status_code == 403


def boss_answers(client, ids_to_value):
    boss = client.get("/api/worlds/w1/boss").json()
    answers = {}
    for q in boss["questions"]:
        qid = q["id"]
        if qid in ORDER:
            answers[qid] = [q["items"].index(item) for item in ORDER[qid]]
        else:
            answers[qid] = ids_to_value[qid]
    return answers


def test_boss_pass_awards_badge_once(client):
    solve(client, "alpha")
    solve(client, "beta")
    assert world_one(client)["boss_unlocked"] is True
    before = client.get("/api/profile").json()["xp"]

    first = client.post("/api/worlds/w1/boss", json={"answers": boss_answers(client, CORRECT)}).json()
    assert first["passed"] and first["badge"] == "world-w1" and first["xp_gained"] == BOSS_XP
    second = client.post("/api/worlds/w1/boss", json={"answers": boss_answers(client, CORRECT)}).json()
    assert second["passed"] and second["badge"] is None and second["xp_gained"] == 0
    profile = client.get("/api/profile").json()
    assert profile["badges"] == ["world-w1"]
    assert profile["xp"] == before + BOSS_XP


def test_boss_fail_gives_nothing(client):
    solve(client, "alpha")
    solve(client, "beta")
    result = client.post(
        "/api/worlds/w1/boss", json={"answers": boss_answers(client, WRONG)}
    ).json()
    assert result["passed"] is False and result["badge"] is None


def test_boss_rejects_foreign_or_missing_question_ids(client):
    solve(client, "alpha")
    solve(client, "beta")
    answers = boss_answers(client, CORRECT)
    assert client.post("/api/worlds/w1/boss", json={"answers": {**answers, "q-x": 1}}).status_code == 422
    partial = dict(list(answers.items())[:1])
    assert client.post("/api/worlds/w1/boss", json={"answers": partial}).status_code == 422


def test_unknown_cookie_gets_fresh_player(make_client):
    client = make_client()
    client.cookies.set("player_id", "a" * 32, domain="testserver.local")
    response = client.get("/api/profile")
    assert response.status_code == 200
    assert response.json()["xp"] == 0
    assert client.cookies.get("player_id", domain="testserver.local") != "a" * 32


def test_malformed_cookie_never_500(make_client):
    client = make_client()
    for junk in ["x" * 10_000, "1' OR '1'='1", "../../etc/passwd"]:
        client.cookies.clear()
        client.cookies.set("player_id", junk, domain="testserver.local")
        assert client.get("/api/profile").status_code == 200


def test_cookie_is_httponly_and_players_are_isolated(client):
    response = client.get("/api/profile")
    assert "httponly" in response.headers["set-cookie"].lower()
    assert "samesite=lax" in response.headers["set-cookie"].lower()
    answer(client, "alpha", "q-alpha-1", 1)

    other_browser = TestClient(client.app)
    assert other_browser.get("/api/profile").json()["xp"] == 0
    assert client.get("/api/profile").json()["xp"] == XP_FIRST_TRY
