"""Pydantic v2 models for authored content (worlds, concepts, questions)."""

from datetime import date
from typing import Annotated, Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

Difficulty = Literal["beginner", "intermediate", "advanced"]


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class MultipleChoice(_Strict):
    id: str
    type: Literal["multiple_choice"] = "multiple_choice"
    prompt: str
    options: list[str]
    correct: int

    @model_validator(mode="after")
    def _check(self) -> "MultipleChoice":
        if len(self.options) < 2:
            raise ValueError("multiple_choice needs at least 2 options")
        if not 0 <= self.correct < len(self.options):
            raise ValueError("correct index is out of range of options")
        return self


class Ordering(_Strict):
    id: str
    type: Literal["ordering"] = "ordering"
    prompt: str
    items: list[str]  # stored in the correct order

    @model_validator(mode="after")
    def _check(self) -> "Ordering":
        if len(self.items) < 2:
            raise ValueError("ordering needs at least 2 items")
        return self


class FillBlank(_Strict):
    id: str
    type: Literal["fill_blank"] = "fill_blank"
    prompt: str
    accepted: list[str]

    @model_validator(mode="after")
    def _check(self) -> "FillBlank":
        if "___" not in self.prompt:
            raise ValueError("fill_blank prompt must contain ___")
        if not self.accepted:
            raise ValueError("fill_blank needs at least 1 accepted answer")
        return self


class MatchPairs(_Strict):
    id: str
    type: Literal["match_pairs"] = "match_pairs"
    prompt: str
    pairs: list[tuple[str, str]]

    @model_validator(mode="after")
    def _check(self) -> "MatchPairs":
        if len(self.pairs) < 2:
            raise ValueError("match_pairs needs at least 2 pairs")
        return self


Question = Annotated[
    MultipleChoice | Ordering | FillBlank | MatchPairs,
    Field(discriminator="type"),
]


class Source(_Strict):
    title: str
    url: str


class Concept(_Strict):
    id: str
    world: str
    title: str
    prerequisites: list[str] = Field(default_factory=list)
    difficulty: Difficulty
    lesson_md: str = ""
    questions: list[Question] = Field(default_factory=list)
    lab: str | None = None
    sources: list[Source]
    last_verified: date


class World(_Strict):
    id: str
    title: str
    order: int
    status: Literal["live", "locked"]
    concept_names: list[str] = Field(default_factory=list)  # full list from the source PDF
    concepts: list[str] = Field(default_factory=list)  # authored concept ids


class RealModeSpec(_Strict):
    prompt_template: str


class LabStep(_Strict):
    id: str
    prompt: str
    question: Annotated[Ordering | FillBlank, Field(discriminator="type")]
    mock_output: str


class GuideSection(_Strict):
    """One block of the left-hand guide beside the sandbox."""

    title: str
    body_md: str


class SandboxTest(_Strict):
    name: str
    expr: str  # expression evaluated after the learner's code has run (JavaScript or Python, per the sandbox language)
    expected: Any  # JSON value the expression must deep-equal

    @model_validator(mode="after")
    def _check(self) -> "SandboxTest":
        if not self.name.strip() or not self.expr.strip():
            raise ValueError("sandbox tests need a name and an expression")
        return self


class Sandbox(_Strict):
    """A hands-on coding exercise that runs entirely in the learner's browser."""

    language: Literal["javascript", "python"] = "javascript"
    task_md: str
    starter_code: str
    solution_code: str
    tests: list[SandboxTest]
    hints: list[str] = Field(default_factory=list)
    guide: list[GuideSection] = Field(default_factory=list)

    @model_validator(mode="after")
    def _check(self) -> "Sandbox":
        if len(self.tests) < 2:
            raise ValueError("a sandbox needs at least 2 tests")
        names = [t.name for t in self.tests]
        if len(set(names)) != len(names):
            raise ValueError("sandbox test names must be unique")
        if not self.starter_code.strip() or not self.solution_code.strip():
            raise ValueError("a sandbox needs starter and solution code")
        return self


class Lab(_Strict):
    id: str
    title: str
    concept_id: str
    intro_md: str = ""
    steps: list[LabStep] = Field(default_factory=list)
    sandbox: Sandbox | None = None
    real_mode: RealModeSpec | None = None

    @model_validator(mode="after")
    def _check(self) -> "Lab":
        if not self.steps and self.sandbox is None:
            raise ValueError("a lab needs at least 1 step or a sandbox")
        step_ids = [step.id for step in self.steps]
        if len(set(step_ids)) != len(step_ids):
            raise ValueError("lab step ids must be unique")
        return self


class Catalog(_Strict):
    worlds: dict[str, World]
    concepts: dict[str, Concept]
    labs: dict[str, Lab] = Field(default_factory=dict)
