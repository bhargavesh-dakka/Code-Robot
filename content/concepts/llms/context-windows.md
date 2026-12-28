---
id: context-windows
world: llms
title: Context Windows
prerequisites: [tokenization]
difficulty: beginner
lab: context-windows-lab
sources:
  - {title: "Claude docs: Context windows", url: "https://platform.claude.com/docs/en/build-with-claude/context-windows"}
  - {title: "Gemini API docs: Long context", url: "https://ai.google.dev/gemini-api/docs/long-context"}
  - {title: "OpenAI docs: Prompt engineering (planning for the context window)", url: "https://developers.openai.com/api/docs/guides/prompt-engineering"}
last_verified: 2026-12-28
questions:
  - id: q-context-windows-1
    type: multiple_choice
    prompt: "A chat app sends a system prompt, ten earlier messages and a new question, and the model writes an answer. What counts toward the context window?"
    options:
      - "Only the newest question"
      - "The newest question and the model's answer"
      - "Everything except the system prompt"
      - "The whole request plus the answer"
    correct: 3
  - id: q-context-windows-2
    type: fill_blank
    prompt: "A context window is measured in ___, not in words or characters."
    accepted: [tokens, token]
  - id: q-context-windows-3
    type: multiple_choice
    prompt: "A model's window is far larger than your prompt, so you add every document you have. What is the best description of what may happen?"
    options:
      - "Accuracy and recall can degrade as context grows"
      - "The extra text is ignored, so nothing changes"
      - "The model remembers the documents permanently"
      - "The answer always improves, because more information never hurts"
    correct: 0
  - id: q-context-windows-4
    type: match_pairs
    prompt: "A conversation no longer fits. Match each way of making room with what it does."
    pairs:
      - ["Dropping old messages", "Removes the oldest turns entirely, so their details are gone"]
      - ["Summarizing", "Replaces older turns with a shorter recap"]
      - ["Retrieval (RAG)", "Brings in only the relevant pieces from a larger store"]
---
## What it is

A **context window** is the total amount of text, measured in **tokens**, that a language model can take into account while it produces a response. A token is the small piece of text a tokenizer cuts input into (see the Tokenization lesson). Vendors compare the window to the model's working or short-term memory.

It is not the same as the large body of data the model was trained on. Anything you want the model to use right now, such as your instructions, the chat so far or a document, has to fit inside this window.

## Why it matters

The window is a hard budget. If a request is too big, something has to go, and a long conversation eventually reaches the limit. Without planning, an app either fails on long inputs or silently loses information the user expects the model to remember.

A bigger window does not remove the problem. Claude's documentation points out that more context is not automatically better: as the token count grows, accuracy and recall can degrade, a phenomenon it calls *context rot*. So choosing what goes into the window matters as much as how much fits.

## When to use it

You think about context windows whenever you:

- build a **chat or agent**, where history keeps growing;
- send **long documents**, tool results, images or many search results;
- **choose a model** and want to know whether your inputs will fit (look up the current size on the provider's model page, because sizes differ and change);
- **estimate cost**, since longer input is generally more expensive.

For a single short question you can ignore it.

## How it works

Everything in the request counts toward the window: the system prompt, every message, tool definitions, tool results, and attached documents or images. **The model's answer counts too.** Claude's documentation adds that its reasoning ("thinking") tokens also count. Providers differ in whether input and output share one limit or have separate limits. Google's documentation says some of its newer models share the window across input, thinking and output, while earlier ones used separate input and output budgets. Always read your model's page.

Chat APIs are often **stateless**: the model does not remember earlier calls, so to continue a conversation you send the earlier turns again. Each turn's output becomes part of the next turn's input.

```text
Turn 1 input : system + user1                           -> output1
Turn 2 input : system + user1 + output1 + user2          -> output2
Turn 3 input : system + user1 + output1 + user2 + output2 + user3
```

The input grows every turn. Claude's docs note that chat apps such as claude.ai may instead manage the window on a rolling first-in, first-out basis.

To check a request before sending it, use the provider's token counter. Claude's docs mention a token counting API for this.

## Types and variants

When a conversation no longer fits, there are four common moves. Google's long-context page lists the first three as techniques that smaller windows forced developers to use.

| Strategy | Idea | Trade-off |
|---|---|---|
| Drop old messages | Remove the oldest turns first | Simple, but details are lost |
| Summarize | Replace old turns with a short recap | Keeps the gist, can lose detail, costs an extra step |
| Retrieve (RAG) | Pull only relevant pieces from a larger store | Needs a search system |
| Compact or manage on the server | Let the provider shrink the history | Claude's docs name server-side compaction as the primary strategy for long-running work |

Very large windows also invite simply providing everything up front, but Google's page notes that retrieving several separate facts from a huge context is less reliable than finding a single one.

## Worked example

A made-up toy window of 1,000 tokens (real windows are far larger). Reserve 300 tokens for the answer, so the input may use at most `1000 - 300 = 700`.

| Message | Tokens |
|---|---|
| system prompt | 150 |
| user 1 | 120 |
| assistant 1 | 230 |
| user 2 | 100 |
| assistant 2 | 180 |
| user 3 (new) | 60 |
| **Total** | **840** |

840 is over 700, so trim. Keep the system prompt, drop the oldest other message first:

```text
drop user 1       840 - 120 = 720   still over 700
drop assistant 1  720 - 230 = 490   fits
kept: system 150 + user 2 100 + assistant 2 180 + user 3 60 = 490
```

Note that dropping only "user 1" would have left an answer without its question. Real apps often drop whole turns together, or summarize instead.

## Common mistakes

- **Counting only the input.** The answer needs room too, so reserve space for it.
- **Measuring in words or characters.** Limits are in tokens, and different tokenizers count differently.
- **Dropping the system prompt.** It carries your standing rules, so trim old turns first.
- **Assuming bigger is better.** A huge window is capacity, not a guarantee of quality or low cost.
- **Treating a stateless API as having memory.** If you do not resend history, the model does not know it.

## Key takeaways

- The context window is the token budget for everything the model considers, including its own answer.
- Input grows each turn in a stateless chat, so plan what to keep, drop, summarize or retrieve.
- Keep the system prompt, trim the oldest turns first, and reserve room for the response.
- More context can reduce accuracy, so curate it instead of filling it.
