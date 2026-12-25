"""Content tooling: `python -m app.cli validate [--content-dir DIR] [--max-age-days N]`."""

import argparse
import sys
from datetime import date
from pathlib import Path

from app.config import Settings
from app.content.loader import ContentError, load_catalog

DEFAULT_MAX_AGE_DAYS = 180


def validate(content_dir: Path, max_age_days: int, today: date | None = None) -> int:
    today = today or date.today()
    try:
        catalog = load_catalog(content_dir)
    except ContentError as exc:
        print(f"INVALID: {len(exc.problems)} problem(s)")
        for problem in exc.problems:
            print(f"  - {problem}")
        return 1

    stale = [
        (concept.id, (today - concept.last_verified).days)
        for concept in catalog.concepts.values()
        if (today - concept.last_verified).days > max_age_days
    ]
    for concept_id, age in sorted(stale):
        print(f"WARNING: concept '{concept_id}' last verified {age} days ago (limit {max_age_days})")
    print(
        f"OK: {len(catalog.worlds)} worlds, {len(catalog.concepts)} concepts, "
        f"{len(catalog.labs)} labs, {len(stale)} stale"
    )
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="app.cli")
    sub = parser.add_subparsers(dest="command", required=True)
    check = sub.add_parser("validate", help="validate the content tree")
    check.add_argument("--content-dir", type=Path, default=Settings().content_dir)
    check.add_argument("--max-age-days", type=int, default=DEFAULT_MAX_AGE_DAYS)
    args = parser.parse_args(argv)
    return validate(args.content_dir, args.max_age_days)


if __name__ == "__main__":
    sys.exit(main())
