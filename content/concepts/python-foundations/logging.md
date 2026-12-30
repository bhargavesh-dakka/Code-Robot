---
id: logging
world: python-foundations
title: Logging
prerequisites: [error-handling]
difficulty: intermediate
lab: logging-lab
sources:
  - {title: "Python docs: Logging HOWTO", url: "https://docs.python.org/3/howto/logging.html"}
  - {title: "Python docs: logging, Logging facility for Python", url: "https://docs.python.org/3/library/logging.html"}
  - {title: "pytest docs: How to manage logging", url: "https://docs.pytest.org/en/stable/how-to/logging.html"}
last_verified: 2026-12-30
questions:
  - id: q-logging-1
    type: multiple_choice
    prompt: "A script calls logger.info('started') on a logger from logging.getLogger(__name__). No logging configuration exists anywhere in the program. What happens?"
    options:
      - "The message is printed to the console with an INFO prefix"
      - "Nothing appears, because the effective level is the root's default, WARNING"
      - "Python raises an error because no handler is attached"
      - "The message is written to a file called app.log"
    correct: 1
  - id: q-logging-2
    type: fill_blank
    prompt: "Inside an except block, call logger.___() to record an ERROR message together with the traceback of the exception being handled."
    accepted: [exception, "exception()", "logger.exception", "logger.exception()"]
  - id: q-logging-3
    type: ordering
    prompt: "Put the journey of one log call in order."
    items:
      - "Application code calls logger.warning('disk low')"
      - "The logger compares the event's severity with its effective level and drops it if it is lower"
      - "The event becomes a LogRecord that is passed to the logger's handlers and, through propagation, to its ancestors' handlers"
      - "Each handler checks its own level, then its formatter turns the record into text for its destination"
  - id: q-logging-4
    type: match_pairs
    prompt: "Match each logging component to its job."
    pairs:
      - ["Logger", "The object your code calls; it filters by severity and passes records on"]
      - ["Handler", "Sends records to a destination such as the console or a file"]
      - ["Formatter", "Decides the layout of the final text for a record"]
      - ["Filter", "Gives a finer-grained yes or no on whether a record is kept"]
---
## What it is

**Logging** means recording events while a program runs, so that you can find out later what it did. Each event has a message, optional variable data, and a **level** (also called severity) that says how important it is.

Python ships a standard `logging` module. Its main pieces:

- A **logger** is the object your code calls (`logger.info(...)`). Loggers have dotted names such as `shop.checkout`, forming a hierarchy.
- A **handler** sends records to a destination: the console, a file, a socket, an email address and more.
- A **formatter** decides the layout of the final text.
- A **filter** can make a finer yes-or-no decision about a record.
- A **LogRecord** is the object that carries one event between all of these.

## Why it matters

Once a program runs somewhere you cannot watch, such as a server, a scheduled job or a user's laptop, output and the debugger are not available. Logs are the evidence you have.

Without logging you get either silence or noise. `print()` statements have no severity, cannot be switched off for one module, and always go to the same place. The Python docs recommend `print()` for ordinary console output of a command-line tool, and a logger's `info()` or `debug()` for reporting events during normal operation.

Logging is also how you handle an error you decided to survive. Raise an exception when the caller must know; when a long-running process catches an error and carries on, log it so it does not vanish.

## When to use it

Reach for logging when you want to:

- confirm what happened in normal operation (`info`), or capture detail for diagnosing a problem (`debug`);
- note something unexpected that does not stop the work (`warning`);
- record a suppressed error in a server or worker loop (`error`, `exception`, `critical`).

Skip it when the text is the product. A command that prints its result to the user should `print()`. Also skip it for situations the caller can fix: the docs say to use `warnings.warn()` in library code for an avoidable problem the client application should change, and a logger's `warning()` when the application can do nothing about it.

## How it works

A call such as `logger.warning("disk low")` travels like this:

1. The logger compares the event's level with its **effective level**. If the logger has no level set, it uses its parent's, and so on up to the **root logger**, whose level is `WARNING` by default.
2. If the event passes, a `LogRecord` is created and offered to the logger's handlers.
3. The record then **propagates** to the handlers of each ancestor logger, unless a logger has `propagate` set to `False`. So you usually attach handlers once, near the top of the hierarchy, and let child loggers reuse them.
4. Each handler has its own level, checked next, and its own formatter that turns the record into text.

If nothing is configured at all, a "handler of last resort" prints events of `WARNING` and above to `sys.stderr`, with just the bare message.

Message text is a format string; pass variable data as arguments (`logger.info("charged %s", amount)`) rather than building the string yourself.

## Types and variants

The five standard levels, from least to most severe:

| Level | Number | Typical use |
|---|---|---|
| `DEBUG` | 10 | Detail for diagnosing problems |
| `INFO` | 20 | Confirmation that things work as expected |
| `WARNING` | 30 | Something unexpected, but the software still works |
| `ERROR` | 40 | A function could not be performed |
| `CRITICAL` | 50 | The program itself may not be able to continue |

You can configure logging in three ways: calling the API in Python code, reading an ini-style file with `fileConfig()`, or passing a dictionary to `dictConfig()`. The HOWTO calls the dictionary approach the recommended one for new applications. Whichever you use, `basicConfig()` is the quick way to configure the root logger, and it should run before any logging call.

Handlers come in many kinds. The docs list files, HTTP, SMTP email, sockets, queues, syslog and the Windows event log. You can also write your own handler by subclassing `logging.Handler` and implementing `emit()`, which gives you a place to send records, for example into a list in memory (the lab does this).

**Libraries** follow different rules from applications. The HOWTO strongly advises using a logger with a unique name such as `logging.getLogger(__name__)`, not logging to the root logger, and adding no handler other than `NullHandler` to your library's loggers. Handler setup is the application's decision.

## Worked example

This code builds a logger that writes to an in-memory stream, so we can inspect exactly what was recorded:

```python
import io
import logging

stream = io.StringIO()
handler = logging.StreamHandler(stream)
handler.setFormatter(logging.Formatter("%(levelname)s:%(name)s:%(message)s"))

logger = logging.getLogger("shop.checkout")
logger.setLevel(logging.INFO)
logger.addHandler(handler)
logger.propagate = False

def charge(amount):
    logger.debug("charging %s", amount)
    try:
        if amount <= 0:
            raise ValueError("amount must be positive")
        logger.info("charged %s", amount)
    except ValueError:
        logger.exception("charge failed for %s", amount)

charge(50)
charge(-1)
print(stream.getvalue())
```

Output (the traceback's file and line details vary):

```text
INFO:shop.checkout:charged 50
ERROR:shop.checkout:charge failed for -1
Traceback (most recent call last):
  ...
ValueError: amount must be positive
```

Three things happened. The `debug` call was dropped because the logger's level is `INFO`. The `info` call passed and was formatted. And `logger.exception` wrote an `ERROR` line plus the traceback of the exception being handled.

Real tests use the same idea. pytest's `caplog` fixture captures records so you can assert on `caplog.records` or `caplog.record_tuples`, and pytest automatically shows captured logs of `WARNING` and above for failed tests.

## Common mistakes

- **Expecting `info` output with no configuration.** The root level is `WARNING`, so `info` and `debug` calls vanish until you configure a level and a handler.
- **Calling `logger.exception` outside an `except` block.** The docs say to call it only from an exception handler, since it attaches the exception being handled.
- **Calling `basicConfig()` too late.** It belongs before the first logging call; otherwise those events may not be handled the way you wanted.
- **Adding a handler every time a function runs.** Each `addHandler` call adds another one, so messages repeat. Configure once, at start-up. Two stream handlers on one logger print each message twice, and the library docs warn that a handler attached to a logger and its ancestors may emit the same record more than once.
- **Confusing the two thresholds.** The logger's level and the handler's level are separate checks. A record must pass both to reach the output.
- **Logging to the root logger from a library.** It makes it hard for the application to control your library's output.
- **Logging instead of raising.** Logging an error does not stop the program or tell the caller. When the caller must react, raise.

## Key takeaways

- A logger filters by severity, handlers send records to destinations, and formatters shape the text.
- Create a module-level logger with `logging.getLogger(__name__)` and configure handlers once, in the application.
- The default threshold is `WARNING`, so `info` and `debug` stay silent until you configure them.
- Use `logger.exception` inside an `except` block to keep the traceback.
- In tests, capture records in memory instead of reading files or the console.
