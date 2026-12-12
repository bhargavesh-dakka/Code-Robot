---
# SAMPLE: placeholder lesson used to exercise the engine; the real LLMs world is authored later.
id: context-windows
world: llms
title: Context Windows
prerequisites: [tokenization]
difficulty: beginner
lab: null
sources:
  - {title: "Claude docs: Context windows", url: "https://platform.claude.com/docs/en/build-with-claude/context-windows"}
last_verified: 2026-12-12
questions:
  - id: q-context-windows-1
    type: multiple_choice
    prompt: "Which of these counts toward the context window of a request?"
    options:
      - "Only the user's latest message"
      - "Only the model's reply"
      - "The system prompt, all messages, tool definitions, and the model's output"
      - "Only the data the model was trained on"
    correct: 2
  - id: q-context-windows-2
    type: ordering
    prompt: "Order what happens as a chat grows, from first to last."
    items:
      - "Each turn's input and output are added to the history"
      - "The history is sent again as input on the next turn"
      - "The total approaches the context window limit"
      - "You must trim, summarize, or compact the conversation"
---
# Context Windows

The **context window** is all the text a model can reference when generating a
response, including the response itself. Think of it as the model's working
memory, which is different from the data it was trained on.

Everything in a request counts toward it: the system prompt, every message
(including tool results), tool definitions, and the output the model generates.

In a chat, earlier turns are sent again as input each time, so the total grows
turn by turn. A bigger window is not automatically better: as the token count
grows, accuracy and recall can degrade, so curating what goes into context
matters as much as how much room is left.

If the input alone is larger than the window, the request fails. To stay within
limits you can count tokens before sending and compact or trim older turns.
