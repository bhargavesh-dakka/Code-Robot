---
id: context-windows
world: llms
title: Context Windows
prerequisites: [tokenization]
difficulty: beginner
lab: null
sources:
  - {title: "Claude docs: Context windows", url: "https://platform.claude.com/docs/en/build-with-claude/context-windows"}
  - {title: "Gemini API docs: Long context", url: "https://ai.google.dev/gemini-api/docs/long-context"}
last_verified: 2026-12-25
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
---
A **context window** is the total amount of text, measured in tokens, that a model can take into account when it produces a response. Vendors describe it as the model's working memory. It is not the same as the huge body of data the model was trained on: anything you want the model to use *right now* has to fit inside this window.

## Why it matters

The window is a hard budget. If a request is too big, something has to go, and a long conversation will eventually hit the limit. Designing around it is a core part of building LLM apps.

## How it works

Everything in the request uses up the window: the system prompt, every earlier message, tool definitions, tool results, and any documents or images. The **response counts too**. Some models also count their hidden reasoning tokens against it, and some APIs track input and output limits separately, so check your model's documentation.

Many chat APIs (Claude's Messages API, for example) are stateless: to continue a conversation, the earlier turns are sent again with each new request, so the input grows every turn.

```text
Turn 1 input : system + user1                          -> output1
Turn 2 input : system + user1 + output1 + user2         -> output2
Turn 3 input : system + user1 + output1 + user2 + output2 + user3
```

When the budget runs out, common options are to drop old messages, summarize them, retrieve only the relevant pieces from a larger store (retrieval-augmented generation, RAG), or filter what you send.

## A common mistake

Believing bigger is always better. Window sizes differ by model and change often, so look up the current number on your provider's model page. But a larger window is capacity, not a guarantee of quality. Claude's documentation notes that accuracy and recall can degrade as token count grows, a phenomenon it calls *context rot*, so deciding what to put in context matters as much as how much fits. Also remember that long requests have price and size implications, so check your provider's pricing and limits pages.
