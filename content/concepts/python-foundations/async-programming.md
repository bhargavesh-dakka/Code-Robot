---
id: async-programming
world: python-foundations
title: Async Programming
prerequisites: [error-handling]
difficulty: intermediate
lab: async-programming-lab
sources:
  - {title: "Python docs: Coroutines and tasks", url: "https://docs.python.org/3/library/asyncio-task.html"}
  - {title: "Python docs: Developing with asyncio", url: "https://docs.python.org/3/library/asyncio-dev.html"}
  - {title: "Python docs: Event loop", url: "https://docs.python.org/3/library/asyncio-eventloop.html"}
last_verified: 2026-12-30
questions:
  - id: q-async-programming-1
    type: multiple_choice
    prompt: "You call `fetch(\"a\")`, where `fetch` is defined with `async def`, and you do not await it or wrap it in a task. What happens?"
    options:
      - "It runs to completion immediately and returns its result"
      - "It runs in a background thread"
      - "You get a coroutine object and the body does not run"
      - "It raises an error straight away"
    correct: 2
  - id: q-async-programming-2
    type: match_pairs
    prompt: "Match each asyncio tool to what it does."
    pairs:
      - ["asyncio.run(main())", "Starts an event loop and runs the top-level coroutine"]
      - ["asyncio.create_task(coro)", "Schedules a coroutine to run concurrently as a Task"]
      - ["asyncio.gather(*aws)", "Runs awaitables together and returns results in the order given"]
      - ["asyncio.wait_for(aw, t)", "Cancels the awaitable and raises a timeout error if it takes too long"]
  - id: q-async-programming-3
    type: fill_blank
    prompt: "Inside a coroutine, the keyword ___ suspends it until an awaitable is done, which lets the event loop run other tasks."
    accepted: [await, "await keyword", "the await keyword"]
  - id: q-async-programming-4
    type: multiple_choice
    prompt: "With `asyncio.gather(a(), b(), c())` and the default `return_exceptions=False`, `b()` raises an error. What happens to the other two?"
    options:
      - "The other two are cancelled immediately, so nothing else runs"
      - "The first exception reaches the awaiting code; the others run on"
      - "gather waits for the other two, then raises all three outcomes together"
      - "The other two are paused until the exception has been handled"
    correct: 1
---
## What it is

**Asynchronous programming** lets one program make progress on many jobs that spend most of their time *waiting*, such as web requests, database calls or timers, without using one thread per job. In Python the standard tool is the **asyncio** library.

Key terms:

- **Coroutine function**: a function defined with `async def`.
- **Coroutine object**: what you get when you call it. Calling it does not run the body.
- **`await`**: pauses the current coroutine until another awaitable is finished.
- **Event loop**: the scheduler that runs tasks, one at a time, switching between them whenever one awaits.
- **Task**: a coroutine wrapped so the loop runs it "soon", alongside other tasks.

## Why it matters

Waiting is slow. If you download three pages one after another and each takes a second, you wait about three seconds even though your program did almost nothing. With asyncio the three waits overlap.

This is everyday work in AI engineering: calling model APIs for many prompts, fetching documents, or serving many users from one web server. Without async, you either wait in line or you reach for threads.

## When to use it

Reach for asyncio when your program is **I/O-bound**: it spends its time waiting on networks, disks or timers, and you have many such jobs. Web servers and API clients are typical.

You can skip it when:

- the program is a short script doing one thing at a time;
- the work is **CPU-bound** (heavy calculation). Async does not make calculations faster, because the loop runs one task at a time. See the next lesson, *Blocking Calls in Async Code*;
- the libraries you need are all synchronous. Calling a synchronous function directly inside a coroutine blocks the loop, as the next lesson explains.

## How it works

1. `asyncio.run(main())` starts an event loop and runs `main()`, your top-level coroutine.
2. A coroutine runs until it reaches an `await` that has to wait. It then **suspends**, and the loop picks the next ready task.
3. When the awaited thing finishes (a timer fires, data arrives), the task becomes ready and the loop resumes it later.
4. Only one task runs at any instant, in one thread. Tasks cooperate by awaiting. Nothing is forced to stop.

Two ways to start work:

```python
result = await fetch("a")            # run it now and wait: sequential
task = asyncio.create_task(fetch("a"))  # schedule it: it runs while you carry on
result = await task                  # collect it later
```

The Python docs warn that the loop keeps only weak references to tasks. Keep your own reference to a task you create, or it may be garbage-collected before it finishes.

## Types and variants

| Tool | Use it to | Trade-off |
|---|---|---|
| `await coro()` | Run one thing and wait | Sequential, simplest |
| `asyncio.gather(*aws)` | Run many at once, get a list of results in input order | With the default settings the first exception propagates, and the other awaitables are **not** cancelled |
| `gather(..., return_exceptions=True)` | Collect every outcome, good or bad | You must check each item for an exception |
| `asyncio.TaskGroup` (Python 3.11+) | Run a group of related tasks safely | If one task fails, the rest are cancelled and the errors are raised together as an `ExceptionGroup` |
| `asyncio.wait_for(aw, timeout)` | Give up on slow work | It cancels the awaitable and raises `TimeoutError` |

The docs call `TaskGroup` the more modern alternative to `create_task` plus manual waiting, with stronger safety guarantees than `gather`.

## Worked example

Three fake downloads with different delays. This runs as written on a recent Python:

```python
import asyncio

async def fetch(name, delay):
    print("start", name)
    await asyncio.sleep(delay)
    print("end", name)
    return name.upper()

async def main():
    results = await asyncio.gather(fetch("a", 0.02), fetch("b", 0.01), fetch("c", 0.03))
    print(results)

asyncio.run(main())
```

Output:

```text
start a
start b
start c
end b
end a
end c
['A', 'B', 'C']
```

Read the order. All three start before any ends, because each `await asyncio.sleep` hands control back to the loop. They end by delay (`b`, `a`, `c`), but the **result list keeps the order you passed in**. Awaiting the three calls one after another instead would print `start a, end a, start b, end b, ...`.

Timeouts use the same tools. Inside a coroutine:

```python
try:
    await asyncio.wait_for(fetch("slow", 0.5), 0.01)
except TimeoutError:
    print("timeout")
```

`wait_for` cancels `fetch("slow", ...)`: it receives `asyncio.CancelledError` at its `await`. That is why `end slow` is never printed. In the lab you will build these patterns and check the **order of events**, not the elapsed time.

## Common mistakes

- **Forgetting `await`.** `fetch("a")` alone creates a coroutine and never runs it. Python emits a `RuntimeWarning: coroutine ... was never awaited`.
- **Creating a task and never looking at it.** If it fails and nobody awaits it, asyncio only logs `Task exception was never retrieved` when it is cleaned up. Await your tasks, use `gather`, or use a `TaskGroup`.
- **Swallowing cancellation.** `asyncio.CancelledError` is a subclass of `BaseException`, so `except Exception` does not catch it. If you catch it (or use a bare `except`), re-raise it after cleanup, or timeouts and task groups misbehave.
- **Believing async is parallel.** It overlaps *waiting*. Two CPU-heavy coroutines still take turns on one thread.
- **Calling slow, blocking functions inside a coroutine.** They freeze the whole loop. That is the topic of the next lesson.

## Key takeaways

- `async def` creates coroutines; they run only when awaited or scheduled as tasks.
- The event loop runs one task at a time and switches at `await`. That overlaps waiting, not computing.
- `gather` returns results in input order; `TaskGroup` is safer when tasks can fail; `wait_for` adds a timeout by cancelling.
- Always await or collect your tasks, and re-raise `CancelledError` if you catch it.
