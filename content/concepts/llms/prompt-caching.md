---
id: prompt-caching
world: llms
title: Prompt Caching
prerequisites: [context-windows]
difficulty: intermediate
lab: prompt-caching-lab
sources:
  - {title: "Claude docs: Prompt caching", url: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching"}
  - {title: "OpenAI docs: Prompt caching", url: "https://developers.openai.com/api/docs/guides/prompt-caching"}
last_verified: 2026-12-27
questions:
  - id: q-prompt-caching-1
    type: multiple_choice
    prompt: "Two requests share the same long system prompt, but the second request changes one word in the very first line of it. What does prefix-based caching do?"
    options:
      - "Reuses the whole prompt, because most of the text is identical"
      - "Cannot reuse the saved work from that changed point onward, because the prefix no longer matches"
      - "Reuses only the user message, because it is the newest part"
      - "Reuses everything and bills the changed word at a lower rate"
    correct: 1
  - id: q-prompt-caching-2
    type: fill_blank
    prompt: "Prompt caching can only reuse work for the unchanged tokens at the beginning of a prompt, known as the ___."
    accepted: [prefix, prompt prefix, shared prefix]
  - id: q-prompt-caching-3
    type: ordering
    prompt: "Order what happens across two requests that share a long prefix."
    items:
      - "The first request processes the full prompt and a cache entry is written for the prefix"
      - "A later request starts with exactly the same prefix"
      - "The provider finds a matching, unexpired cache entry"
      - "Only the new part after the prefix is processed from scratch"
  - id: q-prompt-caching-4
    type: multiple_choice
    prompt: "You mark a prompt for caching, but it is shorter than the model's minimum cacheable length. According to Claude's docs, what happens?"
    options:
      - "The API returns an error so you can fix the prompt"
      - "The API pads the prompt until it is long enough"
      - "The prompt is processed normally without caching, with no error, so you must check the usage fields"
      - "The prompt is cached anyway, but for a shorter time"
    correct: 2
---
## What it is

**Prompt caching** lets a model provider reuse work it already did on the *start* of a prompt. Many applications send the same long block of text with every request: instructions, reference documents, tool descriptions, examples. Without caching, the model reprocesses that block each time.

Key terms:

- **Prefix:** the unchanged tokens at the beginning of a prompt.
- **KV states (key-value states):** intermediate numbers the model computes while reading input tokens, so it can refer back to earlier tokens. OpenAI's docs say the cache stores these states for a reusable prefix, not the tokens themselves. The KV Cache lesson goes deeper.
- **Cache hit / miss:** a hit means a stored entry matched the start of your request; a miss means it did not.
- **Cache breakpoint:** a marker for where a reusable prefix ends.

## Why it matters

Reusing a prefix can make requests faster and cheaper, because the matched part is not recomputed. Both OpenAI and Claude describe reduced cost and latency for repeated prefixes. The savings grow with the size of the repeated part and the number of requests that share it. A long system prompt plus a manual, reused thousands of times a day, is the classic case.

Without understanding it, you can lose the benefit by accident: one changed word near the top of a prompt means nothing after that point can be reused.

## When to use it

Use it when a prompt has a long, stable beginning that many requests share:

- a long system prompt or many few-shot examples;
- a large document that users ask many questions about;
- tool definitions in an agent that makes many calls;
- long multi-turn conversations, where earlier turns repeat in every request.

Skip it for short prompts (below a minimum length nothing is cached), for one-off requests, and when requests are so rare that entries expire before the next one arrives.

## How it works

1. **First request.** The provider processes the whole prompt and writes an entry for the prefix.
2. **Later request.** The provider looks for a stored entry that matches the start of the new prompt. Matching must be exact: OpenAI says the entire rendered prefix must match, so a change before a breakpoint means the part after it cannot match the existing entry.
3. **Hit.** Only the tokens after the matched prefix are processed fresh.
4. **Expiry.** Entries live for a limited time. On Claude, using an entry refreshes it at no extra cost.

Details worth knowing:

- Each model has a **minimum cacheable length**. Claude's docs say a shorter prompt is processed without caching, with no error, so check the usage fields: Claude reports cache creation and cache read token counts, OpenAI reports cached tokens in its usage data.
- A Claude cache entry becomes available only after the first response starts, so parallel requests sent at the same moment may not hit it.
- OpenAI notes cached states live on individual machines, so a request must reach a machine that holds a matching, unexpired entry. A matching prefix does not guarantee a hit.
- Caches are not shared across organizations (OpenAI).

## Types and variants

| Style | How you get it | Notes |
|---|---|---|
| Automatic or implicit | Provider picks breakpoints. On OpenAI it is on by default for supported models; on Claude you opt in with one top-level `cache_control` field | Easiest. Fits growing conversations |
| Explicit breakpoints | You mark where the reusable prefix ends | More control. Claude allows up to four breakpoints per request, and OpenAI newer models allow up to four cache writes |
| Different lifetimes | Some providers let you pay more to keep entries longer | Claude offers a 1-hour option; OpenAI's options depend on the model |

Pricing differs by vendor and model. Both vendors document cheaper reads than ordinary input, and some charge extra to write an entry while others do not. Read the current pricing page; the numbers change.

## Worked example

An assistant sends the same 5,000-token policy document with every question, over 4 requests. To compare costs, use illustrative multipliers of 1.25x the normal input price to write the entry and 0.1x to read it. Both vendors document multipliers of about this size for some models, but check your model.

| | Cost in "normal-price tokens" |
|---|---|
| No caching: 4 x 5,000 | 20,000 |
| Caching: one write 1.25 x 5,000 plus three reads 3 x 0.1 x 5,000 | 6,250 + 1,500 = 7,750 |

That is about 39% of the original for the policy part (questions and answers are extra either way). OpenAI's docs give a similar calculation for newer models: one write plus nine full reads costs 2.15x the ordinary input cost against 10x without caching.

Now the matching rule on toy tokens, with a minimum cacheable length of 2:

| Request | Tokens | Reused prefix |
|---|---|---|
| 1 | `sys pol q1` | 0 (first request) |
| 2 | `sys pol q2` | 2 (`sys pol`) |
| 3 | `time sys pol q3` | 0 (starts differently) |

Request 3 holds the same policy, but a new first token breaks the match from the very first position. The sandbox lab has you compute these numbers.

## Common mistakes

- **Changing something early in the prompt.** A timestamp, a reworded instruction or a reordered tool definition ruins the prefix after that point.
- **Assuming it worked.** Below the minimum length or after expiry you get ordinary processing. Check the usage fields and measure your hit rate.
- **Sending parallel first requests.** Wait for the first response to start if you want the rest to hit.
- **Marking the wrong block.** On Claude, marking a block that changes every request writes a new entry each time and never reads one.

## Key takeaways

- Prompt caching reuses the work done on an identical prefix of earlier requests.
- A match must be exact from the first token, so any early change defeats it.
- Short prompts, expiry and routing can all cause misses; verify with the usage fields.
- Prices and lifetimes differ by provider and model, so check the current docs.
