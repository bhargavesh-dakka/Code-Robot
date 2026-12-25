"""Load and validate the content tree into a Catalog.

Layout: <content_dir>/worlds/*.yaml, <content_dir>/concepts/**/<id>.md
(YAML front matter between `---` lines, then the Markdown lesson body) and
<content_dir>/labs/*.yaml.
"""

import re
from pathlib import Path
from typing import Any, TypeVar

import yaml
from pydantic import BaseModel, ValidationError

from app.content.models import Catalog, Concept, Lab, World

M = TypeVar("M", bound=BaseModel)
_RAW_ID = re.compile(r"^id:\s*['\"]?([^\s'\"#]+)", re.MULTILINE)
_FRONT_MATTER = re.compile(r"\A---\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n|\Z)(.*)\Z", re.DOTALL)


class ContentError(Exception):
    def __init__(self, problems: list[str]):
        self.problems = problems
        super().__init__(f"{len(problems)} content problem(s):\n- " + "\n- ".join(problems))


def _read_text(path: Path, problems: list[str]) -> str | None:
    try:
        return path.read_text(encoding="utf-8-sig")  # tolerate a Windows BOM
    except (OSError, UnicodeDecodeError) as exc:
        problems.append(f"{path.name}: cannot read file: {exc}")
        return None


def _raw_id(data: Any, text: str) -> str | None:
    """Best-effort id of a file that failed to load, so dependants are not blamed."""
    if isinstance(data, dict) and isinstance(data.get("id"), str):
        return data["id"]
    found = _RAW_ID.search(text)
    return found.group(1) if found else None


def _read_yaml(path: Path, text: str, problems: list[str]) -> Any:
    try:
        return yaml.safe_load(text)
    except yaml.YAMLError as exc:
        problems.append(f"{path.name}: invalid YAML: {exc}")
        return None


def _validate(model: type[M], data: Any, path: Path, problems: list[str]) -> M | None:
    if not isinstance(data, dict):
        problems.append(f"{path.name}: expected a mapping at top level")
        return None
    try:
        return model.model_validate(data)
    except ValidationError as exc:
        for err in exc.errors():
            loc = ".".join(str(p) for p in err["loc"])
            problems.append(f"{path.name}: {loc or '<root>'}: {err['msg']}")
        return None


def _find_cycles(concepts: dict[str, Concept]) -> list[list[str]]:
    cycles: list[list[str]] = []
    state: dict[str, int] = {}  # 1 = on the DFS stack, 2 = finished
    stack: list[str] = []

    def visit(cid: str) -> None:
        state[cid] = 1
        stack.append(cid)
        for pre in concepts[cid].prerequisites:
            if pre not in concepts:
                continue
            if state.get(pre) == 1:
                cycles.append(stack[stack.index(pre):] + [pre])
            elif pre not in state:
                visit(pre)
        stack.pop()
        state[cid] = 2

    for cid in concepts:
        if cid not in state:
            visit(cid)
    return cycles


def load_catalog(content_dir: Path) -> Catalog:
    problems: list[str] = []
    worlds: dict[str, World] = {}
    concepts: dict[str, Concept] = {}
    all_concepts: list[Concept] = []  # includes duplicate-id concepts, so their faults are reported
    failed_worlds: set[str] = set()
    failed_concepts: set[str] = set()
    failed_labs: set[str] = set()
    labs: dict[str, Lab] = {}

    for path in sorted((content_dir / "worlds").glob("*.yaml")):
        text = _read_text(path, problems)
        if text is None:
            continue
        data = _read_yaml(path, text, problems)
        world = _validate(World, data, path, problems)
        if world is None:
            if (rid := _raw_id(data, text)) is not None:
                failed_worlds.add(rid)
            continue
        if world.id in worlds:
            problems.append(f"{path.name}: duplicate world id '{world.id}'")
        else:
            worlds[world.id] = world

    for path in sorted((content_dir / "concepts").rglob("*.md")):
        text = _read_text(path, problems)
        if text is None:
            continue
        match = _FRONT_MATTER.match(text)
        if not match:
            problems.append(f"{path.name}: missing YAML front matter")
            continue
        data = _read_yaml(path, match.group(1), problems)
        if isinstance(data, dict):
            data["lesson_md"] = match.group(2).lstrip("\r\n")
        concept = _validate(Concept, data, path, problems)
        if concept is None:
            if (rid := _raw_id(data, match.group(1))) is not None:
                failed_concepts.add(rid)
            continue
        all_concepts.append(concept)
        if concept.id in concepts:
            problems.append(f"{path.name}: duplicate concept id '{concept.id}'")
        else:
            concepts[concept.id] = concept

    for path in sorted((content_dir / "labs").glob("*.yaml")):
        text = _read_text(path, problems)
        if text is None:
            continue
        data = _read_yaml(path, text, problems)
        lab = _validate(Lab, data, path, problems)
        if lab is None:
            if (rid := _raw_id(data, text)) is not None:
                failed_labs.add(rid)
            continue
        if lab.id in labs:
            problems.append(f"{path.name}: duplicate lab id '{lab.id}'")
        else:
            labs[lab.id] = lab

    question_ids: dict[str, str] = {}

    def claim_question(question_id: str, owner: str, label: str) -> None:
        if question_id in question_ids:
            problems.append(
                f"{label}: duplicate question id '{question_id}' (also in '{question_ids[question_id]}')"
            )
        else:
            question_ids[question_id] = owner

    for concept in all_concepts:
        if not concept.sources:
            problems.append(f"concept '{concept.id}': sources must not be empty")
        if concept.world not in worlds and concept.world not in failed_worlds:
            problems.append(f"concept '{concept.id}': unknown world '{concept.world}'")
        for pre in concept.prerequisites:
            if pre not in concepts and pre not in failed_concepts:
                problems.append(f"concept '{concept.id}': dangling prerequisite '{pre}'")
        if concept.lab is not None and concept.lab not in labs and concept.lab not in failed_labs:
            problems.append(f"concept '{concept.id}': unknown lab '{concept.lab}'")
        for q in concept.questions:
            claim_question(q.id, concept.id, f"concept '{concept.id}'")

    for lab in labs.values():
        if lab.concept_id not in concepts and lab.concept_id not in failed_concepts:
            problems.append(f"lab '{lab.id}': unknown concept '{lab.concept_id}'")
        for step in lab.steps:
            claim_question(step.question.id, lab.id, f"lab '{lab.id}'")

    for world in worlds.values():
        for cid in world.concepts:
            if cid in failed_concepts:
                continue
            if cid not in concepts:
                problems.append(f"world '{world.id}': unknown concept '{cid}'")
            elif concepts[cid].world != world.id:
                problems.append(
                    f"world '{world.id}': concept '{cid}' belongs to world '{concepts[cid].world}'"
                )

    for cycle in _find_cycles(concepts):
        problems.append("prerequisite cycle: " + " -> ".join(cycle))

    if problems:
        raise ContentError(problems)
    return Catalog(worlds=worlds, concepts=concepts, labs=labs)
