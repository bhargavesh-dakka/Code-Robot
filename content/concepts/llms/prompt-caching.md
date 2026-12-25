---
id: prompt-caching
world: llms
title: Prompt Caching
prerequisites: [context-windows]
difficulty: intermediate
lab: null
sources:
  - {title: "Claude docs: Prompt caching", url: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching"}
  - {title: "OpenAI docs: Prompt caching", url: "https://developers.openai.com/api/docs/guides/prompt-caching"}
last_verified: 2026-12-25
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
---
**Prompt caching** lets a provider reuse work it already did on the start of a prompt. Many applications send the same long block of text with every request (instructions, documents, tool definitions, examples), and reprocessing it each time wastes compute.

## What is actually saved

When a model reads input tokens it builds internal states (key-value states, covered in the KV Cache lesson). OpenAI's docs say the cache stores those states for a reusable **prefix**, not the tokens themselves. A later request with the same prefix can skip that work and only process what is new.

## Why it matters

Reused tokens can be cheaper and faster. Vendors differ in the details: some enable caching by default, others ask you to mark where a cacheable prefix ends, and some charge a premium for writing an entry. Read the current docs for rates, lifetimes and minimum prompt lengths; they change and are not repeated here.

## How it works

The idea is the same everywhere:

1. The first request processes the whole prompt and writes an entry for the prefix.
2. A later request that begins with the *identical* prefix gets a hit, and only the remaining new tokens are processed.
3. Entries expire after a limited time, and very short prompts may not be cached at all.

Example: an assistant always sends a 5,000-token policy document followed by a different question. Request 1 writes the policy prefix. Requests 2, 3 and 4 hit the cache for the policy and process only their own question.

Two practical details from the Claude docs: an entry becomes available only after the first response starts, so parallel requests sent at once may not hit it; and a prompt below the model's minimum length is processed without caching and without an error, so check the usage fields in the response (cache read and cache creation counts) rather than assuming it worked. OpenAI similarly reports cached tokens in its usage data.

## Common mistake

Matching has to be exact from the start. Changing anything before the end of the prefix (a timestamp, a reworded instruction, a reordered tool definition) means the saved work after that point cannot be reused. A matching prefix also does not guarantee a hit, since entries expire and routing can matter, so measure your hit rate. The next lesson covers how to order a prompt to avoid this.
