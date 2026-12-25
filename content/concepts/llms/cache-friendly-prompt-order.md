---
id: cache-friendly-prompt-order
world: llms
title: Cache-friendly Prompt Order
prerequisites: [prompt-caching, system-prompts]
difficulty: intermediate
lab: prompt-assembly-lab
sources:
  - {title: "Claude docs: Prompt caching (structuring your prompt)", url: "https://platform.claude.com/docs/en/build-with-claude/prompt-caching"}
  - {title: "OpenAI docs: Prompt caching (how to optimize)", url: "https://developers.openai.com/api/docs/guides/prompt-caching"}
last_verified: 2026-12-25
questions:
  - id: q-cache-friendly-prompt-order-1
    type: ordering
    prompt: "Order these parts of a request from most stable (put first) to least stable (put last)."
    items:
      - "Fixed system instructions"
      - "A reference document shared by all users"
      - "Earlier turns of this conversation"
      - "The new user message with the current timestamp"
  - id: q-cache-friendly-prompt-order-2
    type: multiple_choice
    prompt: "Your prompt is a large static context followed by one block that holds a per-request timestamp and the user's question. Where should the cache breakpoint go (for providers where you mark one)?"
    options:
      - "On the last block, so everything is cached"
      - "On the timestamp block, because it is the newest"
      - "At the end of the static context, before the changing block"
      - "Nowhere, because blocks with timestamps cannot be cached"
    correct: 2
  - id: q-cache-friendly-prompt-order-3
    type: fill_blank
    prompt: "In a growing chat, to keep the earlier prefix identical you should ___ new messages to the end instead of rewriting earlier turns."
    accepted: [append, add, appending, adding]
---
Prompt caching only helps when a request *starts* the same way as an earlier one. So the order in which you assemble a prompt decides how much of it can be reused. The rule: **stable content first, changing content last**.

## A cache-friendly layout

From most stable to least stable:

1. Tool definitions and fixed system instructions
2. Reference material and examples shared across requests
3. Conversation history so far (it only grows at the end)
4. The newest input: the user's question and anything per-request, such as a timestamp or user-specific data

Both Claude's and OpenAI's docs say the same thing in different words. Claude builds its cache prefix in the order tools, then system, then messages, and advises putting static content at the beginning. OpenAI advises placing timestamps and other dynamic content at the end of the prompt or in later messages.

## Example

Bad: `"Today is 2026-12-25 14:03. You are a support assistant..."` followed by a 20-page manual. The first line differs on every request, so the shared prefix is empty and nothing after it can be reused.

Good: the same instructions and manual first, then `"Current time: 14:03. Question: ..."` as the last part. Every request now shares the long prefix.

## Where to put the breakpoint

On providers where you mark the end of the cacheable part, mark the last block that is identical across requests. Claude's docs describe a mistake: marking a block that holds a changing timestamp writes a new entry on every request and never reads one. Look-back only finds entries that earlier requests already wrote, not stable content you meant to cache.

## Other things that break the prefix

- Editing, summarizing or truncating earlier turns: append instead, where you can. OpenAI notes that compaction or truncation can reset cache reuse.
- Changing tool definitions between requests: Claude's docs list this as invalidating the whole cache. OpenAI also lists tool changes, along with settings such as the model.
- Putting per-user data in a shared system prompt: it makes the prefix differ for each user.

## Trade-off

Ordering for caching is a design choice, not a rule that outranks correctness. If an instruction truly depends on dynamic data, you may need to place it later; just keep as much stable text in front as you can, and check your cache-hit numbers in the response usage fields.
