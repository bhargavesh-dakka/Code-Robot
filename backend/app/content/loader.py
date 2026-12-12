"""Load and validate the content tree into a Catalog.

Layout: <content_dir>/worlds/*.yaml and <content_dir>/concepts/**/<id>.md
(YAML front matter between `---` lines, then the Markdown lesson body).
"""

import re
from pathlib import Path
from typing import Any

import yaml
from pydantic import BaseModel, ValidationError

from app.content.models import Catalog, Concept, World

_FRONT_MATTER = re.compile(r"\A---\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n|\Z)(.*)\Z", re.DOTALL)


class ContentError(Exception):
    def __init__(self, problems: list[str]):
        self.problems = problems
        super().__init__(f"{len(problems)} content problem(s):\n- " + "\n- ".join(problems))


def _read_yaml(path: Path, text: str, problems: list[str]) -> Any:
    try:
        return yaml.safe_load(text)
    except yaml.YAMLError as exc:
        problems.append(f"{path.name}: invalid YAML: {exc}")
        return None


def _validate[M: BaseModel](model: type[M], data: Any, path: Path, problems: list[str]) -> M | None:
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

    for path in sorted((content_dir / "worlds").glob("*.yaml")):
        data = _read_yaml(path, path.read_text(encoding="utf-8"), problems)
        world = _validate(World, data, path, problems)
        if world is None:
            continue
        if world.id in worlds:
            problems.append(f"{path.name}: duplicate world id '{world.id}'")
        else:
            worlds[world.id] = world

    for path in sorted((content_dir / "concepts").rglob("*.md")):
        match = _FRONT_MATTER.match(path.read_text(encoding="utf-8"))
        if not match:
            problems.append(f"{path.name}: missing YAML front matter")
            continue
        data = _read_yaml(path, match.group(1), problems)
        if isinstance(data, dict):
            data["lesson_md"] = match.group(2).lstrip("\r\n")
        concept = _validate(Concept, data, path, problems)
        if concept is None:
            continue
        if concept.id in concepts:
            problems.append(f"{path.name}: duplicate concept id '{concept.id}'")
        else:
            concepts[concept.id] = concept

    question_ids: dict[str, str] = {}
    for concept in concepts.values():
        if not concept.sources:
            problems.append(f"concept '{concept.id}': sources must not be empty")
        if concept.world not in worlds:
            problems.append(f"concept '{concept.id}': unknown world '{concept.world}'")
        for pre in concept.prerequisites:
            if pre not in concepts:
                problems.append(f"concept '{concept.id}': dangling prerequisite '{pre}'")
        for q in concept.questions:
            if q.id in question_ids:
                problems.append(
                    f"concept '{concept.id}': duplicate question id '{q.id}' "
                    f"(also in '{question_ids[q.id]}')"
                )
            else:
                question_ids[q.id] = concept.id

    for world in worlds.values():
        for cid in world.concepts:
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
    return Catalog(worlds=worlds, concepts=concepts)
