---
id: type-hints
world: python-foundations
title: Type Hints
prerequisites: []
difficulty: beginner
lab: type-hints-lab
sources:
  - {title: "Python docs: typing - Support for type hints", url: "https://docs.python.org/3/library/typing.html"}
  - {title: "PEP 526: Syntax for Variable Annotations", url: "https://peps.python.org/pep-0526/"}
  - {title: "Python docs: Annotations best practices", url: "https://docs.python.org/3/howto/annotations.html"}
  - {title: "mypy docs: Getting started", url: "https://mypy.readthedocs.io/en/stable/getting_started.html"}
  - {title: "mypy docs: Kinds of types", url: "https://mypy.readthedocs.io/en/stable/kinds_of_types.html"}
last_verified: 2026-12-30
questions:
  - id: q-type-hints-1
    type: multiple_choice
    prompt: "You annotate `def double(x: int) -> int` and then call `double(\"ab\")`. When you run the program with plain Python, what happens?"
    options:
      - "Python raises a TypeError before the function body runs"
      - "Python converts \"ab\" to an int automatically"
      - "Python prints a warning, then runs the call"
      - "It returns \"abab\" and raises no error or warning"
    correct: 3
  - id: q-type-hints-2
    type: fill_blank
    prompt: "The type hint `Optional[int]` means the same as `int | ___`."
    accepted: ["None", "NoneType"]
  - id: q-type-hints-3
    type: multiple_choice
    prompt: "A parameter is written `def f(retries: int = 3)`. Do you have to write `Optional[int]` because the argument is optional?"
    options:
      - "Yes, every parameter with a default needs Optional"
      - "Yes, otherwise the default value is rejected"
      - "No, Optional only means None is allowed"
      - "No, because Optional only works on return types"
    correct: 2
  - id: q-type-hints-4
    type: match_pairs
    prompt: "Match each hint to what it describes."
    pairs:
      - ["list[str]", "A list whose items are all strings"]
      - ["tuple[int, str]", "A tuple of exactly two items: an int, then a str"]
      - ["tuple[int, ...]", "A tuple of any length containing only ints"]
      - ["Callable[[int], str]", "A function that takes one int and returns a str"]
---
## What it is

A **type hint** (also called a **type annotation**) is a note you attach to a variable, a function parameter, or a return value that says what kind of value is expected. For example, `edge_length: float` says "this parameter should be a float", and `-> str` says "this function returns a string".

```python
def surface_area_of_cube(edge_length: float) -> str:
    return f"The surface area of the cube is {6 * edge_length ** 2}."
```

This is the example the Python documentation uses. The key fact comes right after it: the Python runtime does **not** enforce function and variable annotations. Hints are information for other tools such as **type checkers**, editors (IDEs) and linters. A **type checker** is a program that reads your code and hints and reports mismatches without running it.

## Why it matters

Python is dynamically typed: a name can hold any value, and a mistake such as passing text where a number is expected only shows up when that line runs. Hints let tools catch that earlier and give you better editor help.

- **Documentation that tools can check.** The signature `def find_user(user_id: int) -> str | None` tells readers what goes in and what may come out, including that `None` is possible.
- **Earlier bug detection.** A type checker can flag a wrong argument or a forgotten `None` case before the code ships.
- **Better editor help.** The typing docs list IDEs among the tools that read hints, so completion and warnings can use them.

PEP 526 is explicit about the limits: Python stays dynamically typed, and the authors have no desire to make hints mandatory.

## When to use it

- **Public functions and shared modules.** Anything other people call benefits most.
- **Code that returns `None` sometimes.** A hint makes callers handle that case.
- **Larger or long-lived projects**, where a checker such as mypy (a later lesson) runs automatically.
- **Data shapes** in classes and records, where each field has a clear type.

You can skip hints in a throwaway script or an exploratory notebook. Hints are also easy to add gradually: mypy's documentation describes migrating by adding hints bit by bit, and a function with no hints at all is simply treated as dynamically typed.

## How it works

The syntax is small:

```python
age: int = 30                  # variable with a value
name: str                      # variable annotation with no value yet
def greet(who: str, times: int = 1) -> str: ...   # parameters and return
```

At run time Python keeps the hints available as data. For a function they are exposed as `func.__annotations__`, a dictionary. A parameter with no hint is simply missing from it. Since Python 3.10, `__annotations__` is guaranteed to work on functions, classes and modules. For arbitrary objects, the Python docs recommend `inspect.get_annotations()` (3.10 and later) rather than reading the attribute directly.

`typing.get_type_hints(obj)` is the friendlier way to read hints. It returns a dictionary of hints for a function, class, module or other callable, and it also evaluates forward references written as strings. It replaces a `None` hint with `types.NoneType`. The docs add a caution: it may execute code contained in annotations, so be careful with untrusted code.

A static checker uses the same hints but never runs the code. In mypy, a function without hints is treated as dynamically typed: its body is not checked, and parameters and return value default to `Any`, a special type meaning "anything goes". Other checkers may handle unhinted code differently.

## Types and variants

| Hint | Meaning |
|---|---|
| `int`, `str`, `float`, `bool` | A plain class |
| `list[str]`, `dict[str, int]` | A container and the types inside it |
| `tuple[int, str]` | Exactly two items of those types |
| `tuple[int, ...]` | Any number of ints |
| `int \| str` or `Union[int, str]` | Either type |
| `int \| None` or `Optional[int]` | An int, or `None` |
| `Callable[[int], str]` | A function taking an int and returning a str |
| `Any` | Opt out of checking for this value |

Some points worth knowing:

- **Built-in generics.** Since Python 3.9 you can write `list[str]` directly. The old `typing.List` is a deprecated alias.
- **Prefer general types for parameters.** The typing docs suggest an abstract type such as `Sequence` or `Iterable` rather than `list` when you only read the items, so callers can pass tuples and other collections.
- **`Optional[X]` is just `X | None`.** The `|` form works from Python 3.10.
- **`Any` versus `object`.** `object` stands for all values but is still an ordinary, type-safe type. `Any` is dynamically typed: mypy permits every operation on it and does not check them. Prefer a precise type, or `object` if you truly mean "anything".
- **Type aliases** give a name to a long hint, for example `type Vector = list[float]` (Python 3.12 and later) or `Vector = list[float]` on older versions.

## Worked example

This code runs as written on a recent Python:

```python
from typing import get_type_hints

def describe(name: str, times: int = 1, nickname: str | None = None) -> str:
    return name * times

print(describe.__annotations__)
print(get_type_hints(describe) == describe.__annotations__)

def double(x: int) -> int:
    return x * 2

print(double("ab"))
```

Output:

```text
{'name': <class 'str'>, 'times': <class 'int'>, 'nickname': str | None, 'return': <class 'str'>}
True
abab
```

Three things to notice. The hints are plain data on the function. `nickname` has a default of `None` and a hint that explicitly allows `None`, which is what `Optional` is for. And `double("ab")` runs without any error and returns `"abab"`, because multiplying a string by an int is legal Python. A checker such as mypy would report a message of the form `Argument 1 to "double" has incompatible type "str"; expected "int"` for that call.

Class fields work the same way:

```python
class Point:
    x: int
    label: str = "origin"

print(get_type_hints(Point))   # {'x': <class 'int'>, 'label': <class 'str'>}
```

## Common mistakes

- **Believing hints are enforced.** Nothing stops a wrong value at run time. If you need runtime validation, you need extra code or a library built for that; PEP 526 says variable annotations are not designed for runtime type checking.
- **Confusing `Optional` with "has a default".** `Optional[int]` means `None` is allowed. `retries: int = 3` is already an optional argument and needs no `Optional`.
- **Leaving out `-> None`.** In mypy, an unannotated return type defaults to `Any`, which lets mistakes such as using the result of a function that returns nothing slip through. Write `-> None` on functions that return nothing.
- **Overusing `Any`.** It silences the checker for that value. mypy's docs warn that it lets you lie to the checker.
- **Hinting every parameter as `list`.** A hint that is stricter than necessary forces callers to convert data; prefer `Iterable` or `Sequence` for read-only parameters.

## Key takeaways

- Type hints describe expected types, and Python stores them but does not enforce them.
- Type checkers, editors and linters read the hints; the runtime ignores them.
- `Optional[X]` means `X | None`; it does not mean "the argument has a default".
- Use `get_type_hints` or `__annotations__` to inspect hints, and `Any` sparingly because it switches checking off.
- Start with hints on function signatures and public APIs; you can add them gradually.
