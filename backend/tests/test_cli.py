from datetime import date
from pathlib import Path

from app.cli import main, validate

FIXTURES = Path(__file__).parent / "fixtures"
REAL_CONTENT = Path(__file__).resolve().parents[2] / "content"


def test_validate_ok_on_real_content(capsys):
    assert main(["validate", "--content-dir", str(REAL_CONTENT), "--max-age-days", "100000"]) == 0
    assert "OK:" in capsys.readouterr().out


def test_validate_fails_and_lists_every_problem(capsys):
    code = main(["validate", "--content-dir", str(FIXTURES / "content_three_faults")])
    out = capsys.readouterr().out
    assert code == 1
    assert "INVALID: 3 problem(s)" in out


def test_validate_warns_on_stale_lesson_without_failing(capsys):
    code = validate(FIXTURES / "content_valid", 180, today=date(2027, 6, 1))
    out = capsys.readouterr().out
    assert code == 0
    assert "WARNING: concept 'alpha'" in out
    assert "2 stale" in out


def test_validate_no_warning_when_fresh(capsys):
    validate(FIXTURES / "content_valid", 180, today=date(2026, 2, 1))
    assert "WARNING" not in capsys.readouterr().out
