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
last_verified: 2026-12-27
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
  - id: q-cache-friendly-prompt-order-4
    type: multiple_choice
    prompt: "On Claude, which change between two otherwise identical requests invalidates the whole cache (tools, system and messages)?"
    options:
      - "Editing the description of a tool definition"
      - "Appending a new message at the end of the conversation"
      - "Asking a longer question in the final message"
      - "Sending the request a minute later"
    correct: 0
---
## What it is

**Cache-friendly prompt order** means arranging the parts of a request so that the text that stays the same across requests comes first and the text that changes comes last. It exists because prompt caching reuses only an identical **prefix**: the unchanged tokens at the very beginning of a prompt (see the Prompt Caching lesson). The order in which you assemble a prompt therefore decides how much of it can ever be reused.

The rule of thumb: **stable first, changing last.**

## Why it matters

Imagine two requests that contain exactly the same 20-page manual. If the first line of one says "Time 14:03" and the other says "Time 14:04", they start differently, so the shared prefix is empty and nothing after it can be reused. Moving that one line to the end can turn almost the whole prompt into a cache hit.

Ordering is free: it needs no new feature, only a different arrangement of the same content.

## When to use it

Apply it whenever you send many requests that share a large block of text: assistants with long instructions, document question answering, agents with many tool definitions, long chats. It matters little for short prompts or one-off calls.

It is a design preference, not a law. If an instruction truly depends on dynamic data, place it later and keep as much stable text in front as you can.

## How it works

Think of the prompt as layers, from least to most likely to change:

1. Tool definitions and fixed system instructions
2. Reference material and examples shared across requests
3. Conversation history so far (it only grows at the end)
4. The newest input: the user's question and anything per-request, such as a timestamp or user-specific data

Both vendors say the same thing in different words. Claude builds its cache prefix in the order tools, then system, then messages, and advises putting static content at the beginning. OpenAI advises putting stable instructions and shared material first, and placing timestamps, user-specific content and other dynamic content at the end or in later messages.

**Where the breakpoint goes.** On providers where you mark the end of the cacheable part, mark the last block that is identical across the requests you want to share. Claude's docs describe the common mistake: marking a block that contains a changing timestamp writes a new entry on every request and never reads one, because its lookup only finds entries earlier requests already wrote, not stable content you meant to cache.

**Growing conversations.** Append new messages instead of rewriting old ones. Each request then starts with the previous request in full, so the earlier part is reusable. OpenAI notes that summarizing, compaction or truncating context can change the prefix and reset cache reuse.

## Types and variants

| Part | Typical change rate | Place |
|---|---|---|
| Tool definitions, system instructions | Rarely (per release) | First |
| Shared documents, examples | Rarely or per day | Next |
| Conversation history | Grows each turn, earlier turns fixed | Middle |
| User question, timestamp, per-user data | Every request | Last |

Things that break the prefix even if you ordered it well:

- **Changing tool definitions.** Claude's docs list this as invalidating the entire cache. OpenAI also lists tool changes among settings that affect the prefix. To vary which tools are usable, OpenAI suggests keeping definitions stable and restricting calls with `tool_choice` or `allowed_tools`.
- **Changing the model or other settings.** OpenAI lists the model, reasoning settings and response format among settings that can change the cached prefix; Claude lists settings such as thinking parameters.
- **Per-user data in a shared system prompt.** The prefix then differs for each user.

## Worked example

Parts of one request, with token counts (illustrative):

| Part | Tokens | Changes per request? |
|---|---|---|
| System instructions | 800 | No |
| Policy document | 4,000 | No |
| Conversation so far | 600 | No (treated as unchanged for this example) |
| User question | 50 | Yes |
| Timestamp line | 10 | Yes |

**Bad order:** timestamp, system, policy, history, question. The first part changes every request, so the reusable prefix is **0 tokens**.

**Good order:** system, policy, history, question, timestamp. The prefix is 800 + 4,000 + 600 = **5,400 tokens** out of 5,460, about 98.9%. The breakpoint belongs on the history block, the last part that stays identical.

The sandbox lab has you reorder parts and compute exactly this prefix length and breakpoint position.

## Common mistakes

- **A timestamp or request id at the top.** Put it at the end, or leave it out if the model does not need it.
- **Marking the changing block as the breakpoint.** Mark the last stable block.
- **Rewriting history.** Editing earlier turns moves the first difference earlier in the prompt.
- **Shuffling tool order or text between requests.** Even a reordered list counts as a change.
- **Not measuring.** Check the cached-token counts in the response usage data.

## Key takeaways

- Caches match an identical prefix, so put stable content first and changing content last.
- A typical order is tools and system, shared material, conversation history, then the newest input.
- Place a breakpoint at the end of the last stable block, never on a block that changes every request.
- Append to conversations rather than rewriting them, and keep tool definitions stable.
