---
id: error-handling
world: python-foundations
title: Error Handling
prerequisites: []
difficulty: beginner
lab: error-handling-lab
sources:
  - {title: "Python Tutorial: Errors and Exceptions", url: "https://docs.python.org/3/tutorial/errors.html"}
  - {title: "Python Library Reference: Built-in Exceptions", url: "https://docs.python.org/3/library/exceptions.html"}
  - {title: "PEP 8: Style Guide for Python Code (Programming Recommendations)", url: "https://peps.python.org/pep-0008/"}
  - {title: "PEP 20: The Zen of Python", url: "https://peps.python.org/pep-0020/"}
last_verified: 2026-12-30
questions:
  - id: q-error-handling-1
    type: multiple_choice
    prompt: "A function has `try: ... except ValueError: ... finally: ...` and its try clause raises a `TypeError`. What happens?"
    options:
      - "The `except ValueError` clause runs, because every exception counts as a ValueError"
      - "The TypeError is silently ignored because the function has a finally clause"
      - "The `finally` clause is skipped, because no handler matched the exception"
      - "The `finally` clause runs, then the TypeError goes on to the caller"
    correct: 3
  - id: q-error-handling-2
    type: fill_blank
    prompt: "The optional ___ clause of a try statement holds code that should run only when the try clause raised no exception."
    accepted: [else, "else clause"]
  - id: q-error-handling-3
    type: ordering
    prompt: "A try statement with except, else and finally runs, and the try clause succeeds. Put the steps in the order they happen."
    items:
      - "The try clause runs to the end without raising"
      - "The except clauses are skipped"
      - "The else clause runs"
      - "The finally clause runs as the last step"
  - id: q-error-handling-4
    type: match_pairs
    prompt: "Match each handling goal to the Python tool."
    pairs:
      - ["Convert a low-level error into your own error and keep the original as its cause", "raise NewError(...) from error"]
      - ["Pass the current exception on to the caller after logging it", "A plain raise inside the except clause"]
      - ["Release a resource whether or not the work failed", "A with statement or a finally clause"]
      - ["Run follow-up code only when nothing was raised", "The else clause"]
---
## What it is

When Python runs a line that is valid but cannot succeed, such as dividing by zero or adding a string to a number, it raises an **exception**. Unlike a **syntax error** (code that cannot even be parsed), an exception happens while the program is running, and the tutorial notes that it is not unconditionally fatal: your code can **handle** it.

An exception is an object. Its type, such as `ZeroDivisionError`, says what went wrong, and its **arguments** (the `args` attribute) carry the details. If nothing handles it, the program stops and prints a **traceback**: the chain of calls that led to the error.

## Why it matters

Programs rely on things that fail: user input, files, networks, other people's data. Without a plan, one bad value crashes everything. With a careless plan, the opposite happens: errors are swallowed and the program carries on with wrong data. PEP 20 puts the balance in one line: errors should never pass silently, unless explicitly silenced.

Good error handling means that every failure is either fixed on purpose, reported to the right place, or allowed to stop the program with a clear message.

## When to use it

- Handle an exception when you **know how to recover**: use a default, ask again, skip one bad record.
- **Translate** an exception when a low-level error would confuse the caller, for example turning a failed `int()` into a `ConfigError` that names the setting.
- **Clean up** with `finally` or `with` when a resource must be released either way.
- Let it **propagate** when you cannot do anything useful. The tutorial advises letting unexpected exceptions pass on, and an unhandled one ends with a traceback that shows where it happened.

Do not wrap whole programs in a catch-all just to avoid crashes. The tutorial advises being as specific as possible about what you catch and letting unexpected exceptions pass on.

## How it works

```python
try:
    ...   # 1. the code you want to protect
except SomeError as error:
    ...   # 2. runs only if SomeError (or a subclass) was raised
else:
    ...   # 3. runs only if the try clause raised nothing
finally:
    ...   # 4. runs in every case, as the last step
```

1. The `try` clause runs. When it raises, the rest of it is skipped.
2. Python checks the `except` clauses in order. The **first one that matches** runs, and at most one handler runs. A clause matches the named class **and its subclasses**.
3. If nothing matches, the exception goes on to outer `try` statements, then the caller, and so on.
4. `finally` runs as the last task whether or not an exception happened. If the exception was not handled, it is re-raised after `finally` finishes.

Two more tools matter. `raise` with no argument inside an `except` clause re-raises the exception being handled. `raise NewError(...) from error` records the original as the **cause**, so the traceback shows both.

## Types and variants

| Clause or tool | Purpose | Runs when |
|---|---|---|
| `except X` | Recover from or translate `X` | A matching exception was raised |
| `else` | Code that depends on the try clause succeeding | The try clause raised nothing |
| `finally` | Clean-up | Always, as the last step |
| `with` | Automatic clean-up for objects that support it, such as files | Always, when the block ends |
| `raise` / `raise ... from` | Re-raise, or replace while keeping the cause | You choose |

You can also define your own exceptions by subclassing `Exception`. The tutorial says most are named with an "Error" suffix, and PEP 8 advises designing hierarchies around what code that **catches** them needs to tell apart, not where they are raised:

```python
class AppError(Exception):
    """Base class for this program's own errors."""


class ConfigError(AppError):
    """A setting is missing or invalid."""
```

Code that catches `AppError` now also handles `ConfigError`.

## Worked example

This reads a port setting. The `try` clause holds only the line that can fail, so we do not accidentally catch errors from elsewhere.

```python
class ConfigError(Exception):
    pass


def parse_port(text):
    try:
        port = int(text)
    except ValueError as error:
        raise ConfigError(f"port must be a whole number, got {text!r}") from error
    return port


def read_port(text, default=8000):
    try:
        port = parse_port(text)
    except ConfigError as error:
        print("config problem:", error)
        port = default
    else:
        print("port ok")
    finally:
        print("done")
    return port


print(read_port("8080"))
print(read_port("eighty"))
```

Output:

```text
port ok
done
8080
config problem: port must be a whole number, got 'eighty'
done
8000
```

In the first call the `else` clause ran; in the second the `except` clause ran. `finally` ran both times. The `ConfigError` also keeps the original `ValueError` as its `__cause__`, so a traceback shows both.

A **retry helper** is another everyday use: call an action, catch a specific failure, wait, and try again, then give up with a clear error after the last attempt. The lab builds one without any real waiting.

## Common mistakes

- **A bare `except:`.** PEP 8 explains that it also catches `SystemExit` and `KeyboardInterrupt`, which makes it harder to stop a program with Control-C and can hide other problems. If you need a broad net, write `except Exception:`. The tutorial's common pattern is to log the error and then re-raise it.
- **Putting too much in `try`.** PEP 8 says to limit the `try` clause to the minimum code needed. Otherwise the handler may catch an error from a different part of the code and mask a bug. The `else` clause is the place for code that must only run after success.
- **Swapping the order of `except` clauses.** The first matching clause wins, so a base class listed before its subclass catches everything and the subclass clause never runs.
- **Returning from `finally`.** A `return`, `break` or `continue` there can cancel an exception that is propagating, and a `return` replaces the value returned from the `try` clause. PEP 8 and the tutorial both discourage it.
- **Losing the cause.** Raising a new exception inside `except` without `from` still attaches the old one implicitly, but `from error` states that the new error is a direct consequence. Use `from None` only when you deliberately hide the original, and then carry its important details into the new message.
- **Deriving from `BaseException`.** PEP 8 says to derive your exceptions from `Exception`.

## Key takeaways

- An exception is an object raised at run time; handle it only where you can do something useful.
- `try` runs the code, `except` handles named errors, `else` runs after success, and `finally` always runs last.
- Catch specific exceptions, keep the `try` clause small, and avoid a bare `except:`.
- Create custom exceptions by subclassing `Exception`, and use `raise ... from error` to keep the original cause.
- Use `with` or `finally` so resources are released even when something fails.
