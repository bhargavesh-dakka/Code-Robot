---
id: mypy
world: python-foundations
title: mypy
prerequisites: [type-hints]
difficulty: intermediate
lab: mypy-lab
sources:
  - {title: "mypy docs: Getting started", url: "https://mypy.readthedocs.io/en/stable/getting_started.html"}
  - {title: "mypy docs: Kinds of types", url: "https://mypy.readthedocs.io/en/stable/kinds_of_types.html"}
  - {title: "mypy docs: Error codes enabled by default", url: "https://mypy.readthedocs.io/en/stable/error_code_list.html"}
  - {title: "mypy docs: The mypy configuration file", url: "https://mypy.readthedocs.io/en/stable/config_file.html"}
  - {title: "mypy docs: Duck type compatibility", url: "https://mypy.readthedocs.io/en/stable/duck_type_compatibility.html"}
last_verified: 2026-12-30
questions:
  - id: q-mypy-1
    type: multiple_choice
    prompt: "You run mypy on a function with no type hints at all, such as `def greeting(name): return 'Hello ' + name`, and then call it with `greeting(123)`. What does mypy do by default?"
    options:
      - "It reports an error, because 123 is not a string"
      - "It guesses the types by running the program once"
      - "It reports nothing and skips the function body"
      - "It refuses to run until you add type hints to it"
    correct: 2
  - id: q-mypy-2
    type: fill_blank
    prompt: "mypy is a ___ type checker: it reports errors without ever running your code."
    accepted: [static, statically]
  - id: q-mypy-3
    type: ordering
    prompt: "Put a typical mypy workflow in order."
    items:
      - "Add type hints to your function signatures"
      - "Run mypy on the file or package"
      - "Read each reported line: file, line number, message and error code"
      - "Fix the code or the hint, then run mypy again"
  - id: q-mypy-4
    type: match_pairs
    prompt: "Match each mypy error code to the mistake it reports."
    pairs:
      - ["arg-type", "An argument's type does not match the parameter's hint"]
      - ["return-value", "The returned value does not match the return hint"]
      - ["assignment", "The assigned value does not fit the variable's declared type"]
      - ["call-arg", "A call has the wrong number or names of arguments"]
---
## What it is

**mypy** is a **static type checker** for Python. "Static" means it studies your source code and its type hints (the previous lesson) and reports problems **without running the program**, much like a linter does. Each problem is printed with a file name, a line number, a message and often an **error code** in square brackets, such as `[arg-type]`.

Key terms:

- **Type checker:** a tool that compares the types your hints promise with how values are actually used.
- **Type inference:** mypy works out the types of many variables on its own, so you do not have to annotate everything.
- **Stub package:** a package that contains only type hints for another library.

mypy is separate from the Python interpreter. You can always run your code even if mypy reports errors, and you are free to ignore them.

## Why it matters

Python will not stop you from passing a number where text is expected until that line actually runs. mypy finds that kind of mistake before you run or ship the code. Because it reads hints, it also keeps the hints honest: a hint that disagrees with the code shows up as an error instead of quietly becoming wrong documentation.

It is also designed for gradual adoption. Run directly on code without hints, it will most likely report little or nothing, and the docs call that a feature, because you can add hints bit by bit.

## When to use it

- On projects that already use type hints and want mistakes caught automatically, for example in continuous integration.
- When you are migrating an existing codebase: start lenient and tighten later.
- When you change a function's signature and want to find the calls that no longer fit.

You can skip it for one-off scripts and notebooks. Also remember what it cannot see: it only checks what the hints and inference allow. Values that arrive from outside the program, such as a parsed JSON file, are not validated by mypy at runtime because mypy does not run.

## How it works

1. **Install and run.** Install it with `python3 -m pip install mypy`, then run `mypy program.py`. It prints the errors it finds.
2. **Typed or untyped.** A function with hints is statically typed: mypy checks its body and every call to it. A function with no hints is dynamically typed, and by default mypy does not check it. Missing hints count as `Any`.
3. **Infer and compare.** Inside typed functions, mypy infers local types. For example, from `output = []` plus later `output.append(num)` it deduces `list[float]`. It then compares inferred and declared types.
4. **Narrow.** After checks such as `isinstance(x, int)` or `x is None`, mypy refines a variable's type inside that branch. This is how a union like `int | None` becomes a plain `int`.
5. **Compatibility rules.** A subtype fits where its parent is expected: `list[str]` fits `Iterable[str]`, and a subclass instance fits its base class. As a special case, `int` is accepted where `float` is expected. `Any` is compatible with everything.
6. **Libraries.** mypy knows the standard library. A third-party library is checked through its own hints if it declares them; otherwise mypy complains about missing type information and suggests installing a stub package, usually named `types-<distribution>`.

## Types and variants

The same tool runs at different strictness levels:

| Setting | Effect |
|---|---|
| Default | Checks functions that have hints; skips unhinted ones |
| `--check-untyped-defs` | Gives limited checking to dynamically typed functions too |
| `--disallow-untyped-defs` | Warns when you add a function with no hints |
| `--strict` | Turns on a number of extra checks at once; the docs say you will basically never get a type-related error at run time without a matching mypy error, unless you circumvent mypy |

Settings can live in a config file. mypy walks up the directory tree and, in each directory, looks for `mypy.ini`, `.mypy.ini`, `pyproject.toml` (a `[tool.mypy]` section) or `setup.cfg`, in that order. It does not merge configuration files. Per-module sections such as `[mypy-mycode.foo.*]` let strict and lenient code live side by side.

Common error codes enabled by default:

| Code | Reports |
|---|---|
| `arg-type` | An argument does not match the parameter's type |
| `call-arg` | Wrong number or names of arguments |
| `return-value` | The returned value does not match the return hint |
| `assignment` | A value does not fit the target's declared type |
| `attr-defined` | An attribute does not exist on that class or module |
| `union-attr` | An attribute is missing on some member of a union, such as `None` |

## Worked example

Save this as `app.py`:

```python
def greeting(name: str) -> str:
    return "Hello " + name


def label(count: int) -> str:
    return count


greeting(3)
total: int = "many"
```

Running `mypy app.py` produces lines in this form (the shape and wording follow the examples in the mypy docs):

```text
app.py:6: error: Incompatible return value type (got "int", expected "str")  [return-value]
app.py:9: error: Argument 1 to "greeting" has incompatible type "int"; expected "str"  [arg-type]
app.py:10: error: Incompatible types in assignment (expression has type "str", variable has type "int")  [assignment]
```

Each line gives the file, the line number, the problem and the code. Python itself would only fail when the `greeting(3)` line actually runs; mypy found all three mistakes without executing anything.

A very common fix is narrowing an optional value:

```python
def my_inc(x: int | None) -> int:
    if x is None:
        return 0
    return x + 1   # here mypy knows x is an int
```

Without the `is None` check, mypy rejects `x + 1` because most operations are not allowed on a value that might be `None`.

The lab for this lesson builds a toy checker in plain Python. It is a **simulation** of the idea, not mypy, and it understands only a few simple cases.

## Common mistakes

- **Expecting errors in code without hints.** By default mypy skips unannotated functions, even if you misuse them. Add hints, or turn on `--check-untyped-defs` or `--disallow-untyped-defs`.
- **Forgetting `-> None`.** An unannotated return type is `Any`, so mistakes like using the result of a function that returns nothing are missed.
- **Scattering `Any` to make errors go away.** It silences the checker for that value, so mypy can no longer protect you there.
- **Assuming a clean run proves the program correct.** mypy checks hint consistency only, not logic and not runtime data.
- **Turning on `--strict` for an old codebase at once.** The docs point to a separate guide, "Using mypy with an existing codebase", for building up to strictness gradually. For new code they suggest starting with `--strict` and toggling off individual checks, for example `--ignore-missing-imports` for untyped third-party libraries.
- **Confusing `Optional[int]` with an optional argument.** It means `None` is a valid value, not that a default exists.

## Key takeaways

- mypy is a static checker: it reads hints and code and reports errors without running anything.
- By default it checks only functions that have hints, so add hints where you want protection.
- Narrowing with `isinstance` and `is None` turns unions into precise types.
- Strictness is configurable, from lenient defaults to `--strict`, and can be set per module in a config file.
- Treat each error as a conversation between your hints and your code: fix whichever one is wrong.
