---
id: blocking-calls-in-async-code
world: python-foundations
title: Blocking Calls in Async Code
prerequisites: [async-programming]
difficulty: advanced
lab: blocking-calls-in-async-code-lab
sources:
  - {title: "Python docs: Developing with asyncio (running blocking code)", url: "https://docs.python.org/3/library/asyncio-dev.html"}
  - {title: "Python docs: Coroutines and tasks (sleep, to_thread)", url: "https://docs.python.org/3/library/asyncio-task.html"}
  - {title: "Python docs: Event loop (run_in_executor and loop methods)", url: "https://docs.python.org/3/library/asyncio-eventloop.html"}
last_verified: 2026-12-30
questions:
  - id: q-blocking-calls-in-async-code-1
    type: multiple_choice
    prompt: "A coroutine calls `time.sleep(2)` instead of `await asyncio.sleep(2)`. Why does that hurt other tasks?"
    options:
      - "`time.sleep` cancels every other task that is waiting on the loop"
      - "`time.sleep` makes Python start a second event loop that competes for the thread"
      - "The loop can switch tasks only at an `await`, and `time.sleep` has none"
      - "`asyncio.sleep` is much faster than `time.sleep`, so the loop falls behind"
    correct: 2
  - id: q-blocking-calls-in-async-code-2
    type: match_pairs
    prompt: "Match each situation to the usual way to keep the event loop responsive."
    pairs:
      - ["A blocking, I/O-bound function you cannot rewrite", "Run it with asyncio.to_thread"]
      - ["A loop you control doing long calculations", "Yield now and then with await asyncio.sleep(0)"]
      - ["Heavy CPU-bound work that must run in parallel", "run_in_executor with a ProcessPoolExecutor"]
      - ["Waiting for a delay inside a coroutine", "await asyncio.sleep(...) instead of time.sleep(...)"]
  - id: q-blocking-calls-in-async-code-3
    type: fill_blank
    prompt: "A task that never awaits keeps the whole ___ loop busy, so no other task can run until it returns."
    accepted: [event, "the event", "asyncio event"]
  - id: q-blocking-calls-in-async-code-4
    type: multiple_choice
    prompt: "You move a pure-Python, CPU-heavy function into `asyncio.to_thread`. In a standard build with the GIL enabled, what should you expect?"
    options:
      - "The loop can still slow down, because the threads take turns running Python code"
      - "The event loop is never affected at all, because the work happens in another thread"
      - "The function runs in parallel on several cores, so nothing slows down"
      - "The function stops working, because threads cannot run CPU-bound work"
    correct: 0
---
## What it is

A **blocking call** is a function call that does not return until its work is finished, and during that time it gives other tasks no chance to run. In asyncio code, that means any ordinary (non-`await`) call that takes a while.

The Python docs say blocking code, whether **CPU-bound** (heavy calculation) or **I/O-bound** (waiting for a file or network), should not be called directly from the event loop thread. The event loop runs all tasks in one thread, so one task that does not yield stops them all.

## Why it matters

The docs give the rule of thumb: if a function does a CPU-intensive calculation for one second, all concurrent asyncio tasks and I/O operations are delayed by one second.

In a service that means other requests freeze while it runs. It is an easy bug to write, because the code looks async: it sits inside an `async def`, and it works fine when you test it alone. The symptom only appears when something else is running at the same time.

## When to use it

You deal with this whenever you add or review code that runs on the event loop:

- **Writing a coroutine:** ask of each plain call, "can this take long?" A file read, a synchronous database or HTTP client, a big JSON parse or a heavy calculation can all stall the loop.
- **Debugging a laggy async app:** if everything is slow together, suspect a blocking call.
- **Choosing a library:** prefer an async-native one, or plan to wrap the sync one.

You can ignore it for calls that finish in microseconds. The point is not to forbid every normal function, only the ones that wait or compute for long.

## How it works

The loop switches tasks only when the running task hits an `await` that suspends. A blocking call never suspends, so the loop is stuck inside it.

`asyncio.sleep` is the model citizen: the docs say it always suspends the current task, and `sleep(0)` is an optimised way to let other tasks run, which long-running functions can use to avoid hogging the loop.

To find offenders, enable **debug mode** (for example `PYTHONASYNCIODEBUG=1` or `asyncio.run(main(), debug=True)`). It logs callbacks that take longer than 100 milliseconds; the threshold lives in `loop.slow_callback_duration`.

## Types and variants

| Problem | Fix | Notes |
|---|---|---|
| Waiting with `time.sleep` | `await asyncio.sleep(...)` | Same wait, but the loop stays free |
| Blocking I/O function | `await asyncio.to_thread(func, *args)` | Runs `func` in another thread. Docs: aimed mainly at I/O-bound functions |
| Long CPU loop you own | Do it in chunks and `await asyncio.sleep(0)` between them | Stays in one thread; the chunk size sets how long the loop can stall |
| CPU-bound work to run in parallel | `loop.run_in_executor` with a process pool | Docs: an executor can use a thread, another interpreter or another process |
| A library with an async version | Use it | No wrapper needed |

Two cautions from the docs. First, `to_thread` with a CPU-bound function: with the GIL enabled the threads take turns running Python code, so the event loop can still slow down. It is not slowed while the function is inside a call that releases the GIL, which long native-code calls often do. Second, asyncio objects are mostly **not thread-safe**: to get back from another thread, use `loop.call_soon_threadsafe` or `asyncio.run_coroutine_threadsafe`, not direct calls.

## Worked example

A `ticker` task prints three ticks, awaiting `asyncio.sleep(0)` between them. It runs next to a worker that is either bad (`time.sleep`) or good (`await asyncio.sleep`):

```python
import asyncio, time

async def ticker():
    for i in range(3):
        print("tick", i)
        await asyncio.sleep(0)

async def bad():
    print("bad: start")
    time.sleep(0.05)          # blocks the whole loop
    print("bad: done")

async def good():
    print("good: start")
    await asyncio.sleep(0.05)  # yields to the loop
    print("good: done")

async def main(worker):
    await asyncio.gather(ticker(), worker())

asyncio.run(main(bad))
asyncio.run(main(good))
```

The order of events (not the timing) is what matters:

Output with `bad`:

```text
tick 0
bad: start
bad: done
tick 1
tick 2
```

Output with `good`:

```text
tick 0
good: start
tick 1
tick 2
good: done
```

With `bad`, the ticker was ready to continue but could not run until `bad: done`. With `good`, ticks and work interleave. The fix is one word, but you could only see it by looking at the order.

The lab uses the same idea with a **virtual clock** instead of real sleeping, so the result is the same on every machine. A heartbeat task records the clock each time it runs; the largest gap between heartbeats is the stall. You turn a blocking worker into a cooperative one and watch the worst stall shrink.

## Common mistakes

- **Thinking `async def` makes code non-blocking.** It only allows `await`. A body without a suspending `await` blocks like any function.
- **Using `time.sleep` for delays in coroutines.** Use `await asyncio.sleep`.
- **Wrapping a blocking function in a coroutine and calling it.** `async def f(): return blocking()` still blocks. The blocking call itself must move, for example into `to_thread`.
- **Expecting `to_thread` to fix CPU-bound work.** With the GIL enabled, threads take turns running Python code, so there is no parallel speed-up and the loop can still slow down. For parallel CPU work, use a process pool.
- **Blocking in logging handlers.** The docs warn that network logging can block the event loop; use a separate thread or non-blocking I/O.
- **Touching loop objects from a worker thread.** Use `call_soon_threadsafe` or `run_coroutine_threadsafe`.

## Key takeaways

- The event loop switches tasks only at `await`, so one long non-awaiting call stalls every task.
- Replace blocking waits with their async versions; move unavoidable blocking calls to threads or processes (`to_thread`, `run_in_executor`).
- For your own long loops, yield with `await asyncio.sleep(0)` between chunks.
- Debug mode flags callbacks that run longer than 100 ms by default.
- Test async behaviour by **order of events**, not by wall-clock time.
