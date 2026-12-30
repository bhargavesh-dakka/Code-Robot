---
id: unit-testing-with-pytest
world: python-foundations
title: Unit Testing with pytest
prerequisites: [error-handling]
difficulty: intermediate
lab: unit-testing-with-pytest-lab
sources:
  - {title: "pytest docs: How to write and report assertions in tests", url: "https://docs.pytest.org/en/stable/how-to/assert.html"}
  - {title: "pytest docs: How to use fixtures", url: "https://docs.pytest.org/en/stable/how-to/fixtures.html"}
  - {title: "pytest docs: How to parametrize fixtures and test functions", url: "https://docs.pytest.org/en/stable/how-to/parametrize.html"}
  - {title: "pytest docs: How to monkeypatch/mock modules and environments", url: "https://docs.pytest.org/en/stable/how-to/monkeypatch.html"}
  - {title: "pytest docs: How to use temporary directories and files in tests", url: "https://docs.pytest.org/en/stable/how-to/tmp_path.html"}
  - {title: "pytest docs: Anatomy of a test", url: "https://docs.pytest.org/en/stable/explanation/anatomy.html"}
  - {title: "pytest docs: Good Integration Practices", url: "https://docs.pytest.org/en/stable/explanation/goodpractices.html"}
  - {title: "Python docs: unittest.mock", url: "https://docs.python.org/3/library/unittest.mock.html"}
last_verified: 2026-12-30
questions:
  - id: q-unit-testing-with-pytest-1
    type: multiple_choice
    prompt: "How does a pytest test function receive a fixture such as discount_file?"
    options:
      - "It imports the fixture at the top of the file and calls it"
      - "It decorates the test with @pytest.fixture"
      - "It declares a parameter with the same name as the fixture"
      - "It returns the fixture's name from the test"
    correct: 2
  - id: q-unit-testing-with-pytest-2
    type: fill_blank
    prompt: "To run one test function once for each row of inputs and expected outputs, decorate it with @pytest.mark.___."
    accepted: [parametrize, "pytest.mark.parametrize", "mark.parametrize"]
  - id: q-unit-testing-with-pytest-3
    type: multiple_choice
    prompt: "A test calls monkeypatch.setenv('DISCOUNT', '10'). When is that change undone?"
    options:
      - "Never; it stays set for the rest of the test session"
      - "When the requesting test or fixture finishes"
      - "Only if you call monkeypatch.undo() yourself"
      - "At the end of the module, after the last test in it"
    correct: 1
  - id: q-unit-testing-with-pytest-4
    type: match_pairs
    prompt: "Match each pytest tool to what it does."
    pairs:
      - ["tmp_path", "A temporary directory, unique to each test"]
      - ["monkeypatch", "Temporarily changes an attribute, dict item or environment variable"]
      - ["pytest.approx", "Compares floating-point numbers within a small tolerance"]
      - ["pytest.raises", "Asserts that a block of code raises a given exception"]
---
## What it is

A **unit test** is a small automated check of one piece of behaviour, usually a single function or class, run in isolation from slow or unpredictable things like networks and databases.

**pytest** is a Python test framework that keeps tests short. A test is just a function whose name starts with `test`, containing plain `assert` statements. You do not subclass anything or learn a family of `assertEqual` methods.

Key terms:

- **Assertion:** a statement that must be true, or the test fails.
- **Fixture:** a function that prepares something a test needs (data, a temporary file) and is handed to the test.
- **Parametrization:** running one test body over several inputs.
- **Test discovery:** how pytest finds your tests without being told.

## Why it matters

Code that is not tested breaks quietly when you change something nearby. A fast suite of unit tests tells you within seconds whether a change broke existing behaviour, so you can refactor with confidence.

pytest cuts the ceremony. A failing `assert` prints the values involved, so you usually see why it failed without adding print statements.

## When to use it

- Pure logic: parsing, calculations, validation, data transformations. These give the best return for the effort.
- Bug fixes: first write a test that fails because of the bug, then fix it.
- Error handling: check that bad input raises the right exception.

When a unit depends on something slow or external (a web API, a clock, a database), replace that dependency with a stand-in so the test stays fast and repeatable. Checking that the real pieces work together is a different job, called integration testing.

## How it works

**Discovery.** By default pytest searches for files named `test_*.py` or `*_test.py`, then collects functions prefixed with `test` (and `test`-prefixed methods inside classes prefixed with `Test`, as long as the class has no `__init__` method). Running `pytest` from your project root is usually enough.

**Anatomy of a test.** The pytest docs describe four steps: **arrange** (prepare the context), **act** (one state-changing step that triggers the behaviour), **assert** (check the result) and **cleanup** (leave nothing behind for other tests).

**Assertions.** pytest rewrites `assert` statements in test modules so that a failure reports the values of the subexpressions. Only test modules are rewritten: asserts in helper modules that are not themselves test modules are not.

**Fixtures.** A test asks for a fixture by declaring a parameter with the fixture's name. pytest runs the fixture and passes in what it returned. By default a fixture runs once per test function, so each test gets fresh data. A fixture that uses `yield` instead of `return` runs its cleanup code after the `yield` once the test finishes. Fixtures shared across files live in `conftest.py`.

## Types and variants

| Tool | What it gives you |
|---|---|
| plain `assert` | Equality, membership and truth checks with detailed failure output |
| `pytest.approx` | Comparing floats without rounding surprises |
| `pytest.raises` | Asserting that code raises a specific exception |
| `@pytest.fixture` | Reusable setup and teardown, optionally with a wider `scope` |
| `@pytest.mark.parametrize` | One test body, many input rows |
| `tmp_path` | A temporary directory unique to each test, as a `pathlib.Path` |
| `monkeypatch` | Safely replacing attributes, dict items and environment variables |

`unittest.mock` from the standard library is another way to replace parts of your system under test; it provides `Mock` objects that record how they were used and a `patch()` decorator.

## Worked example

Suppose `pricing.py` contains:

```python
import os


def apply_discount(price, percent):
    if not 0 <= percent <= 100:
        raise ValueError("percent must be between 0 and 100")
    return round(price * (100 - percent) / 100, 2)


def env_discount():
    return int(os.environ.get("DISCOUNT", "0"))


def read_discount(path):
    return int(path.read_text(encoding="utf-8").strip())
```

And `test_pricing.py` contains:

```python
import pytest

from pricing import apply_discount, env_discount, read_discount


@pytest.mark.parametrize(
    "price, percent, expected",
    [(100, 0, 100.0), (100, 25, 75.0), (80, 12.5, 70.0), (100, 100, 0.0)],
)
def test_apply_discount(price, percent, expected):
    assert apply_discount(price, percent) == expected


def test_rejects_percent_above_100():
    with pytest.raises(ValueError, match="between 0 and 100"):
        apply_discount(100, 101)


@pytest.fixture
def discount_file(tmp_path):
    path = tmp_path / "discount.txt"
    path.write_text("25\n", encoding="utf-8")
    return path


def test_read_discount(discount_file):
    assert read_discount(discount_file) == 25


def test_env_discount(monkeypatch):
    monkeypatch.setenv("DISCOUNT", "10")
    assert env_discount() == 10
```

We ran this with pytest: the parametrized test shows up as four separate tests with ids such as `test_apply_discount[100-25-75.0]`, and all pass. If we add a deliberately wrong test:

```python
def test_deliberate_failure():
    assert apply_discount(100, 25) == 80
```

pytest reports the evidence without any extra code from us:

```text
>       assert apply_discount(100, 25) == 80
E       assert 75.0 == 80
E        +  where 75.0 = apply_discount(100, 25)
```

The `tmp_path` fixture gave each test its own directory, and `monkeypatch` set `DISCOUNT` only for the one test and restored the environment afterwards.

## Common mistakes

- **Returning a boolean instead of asserting.** A test's return value does not decide pass or fail, so `return foo(a) == b` can never fail. pytest emits a `PytestReturnNotNoneWarning` when a test returns something other than `None`. Use `assert`.
- **Patching the wrong name.** Patch the reference your code looks up. If your module does `from os import getcwd`, patch `mymodule.getcwd`, not `os.getcwd`. The docs also warn that patching standard-library objects can break pytest itself.
- **Sharing mutable parameters.** Parameter values are passed as-is without copying, so a test that mutates a list or dict changes what later cases see.
- **Comparing floats with `==`.** Use `pytest.approx` to avoid rounding noise.
- **Testing the wrong exception.** `pytest.raises` accepts the given type or any subclass; check `excinfo.type` if you need the exact type. Use `match=` to check the message, which is matched with `re.search`.
- **Tests that depend on each other.** Each test should arrange its own data, for example through a fixture, so tests pass in any order.
- **Asserting too much at once.** A test with ten asserts hides which behaviour broke. Prefer one behaviour per test.

## Key takeaways

- A pytest test is a `test`-prefixed function that uses plain `assert`; pytest explains failures for you.
- Structure each test as arrange, act, assert and cleanup.
- Fixtures provide fresh setup by naming them as parameters; `yield` fixtures also handle cleanup.
- `parametrize` covers many inputs with one body, and `pytest.raises` covers error paths.
- `tmp_path` gives each test its own directory, and `monkeypatch` undoes its changes when the test ends, so tests stay isolated from the real filesystem and environment.
