---
id: reasoning-models
world: llms
title: Reasoning Models
prerequisites: [chain-of-thought]
difficulty: intermediate
lab: null
sources:
  - {title: "OpenAI: Reasoning models", url: "https://developers.openai.com/api/docs/guides/reasoning"}
  - {title: "Claude docs: Thinking", url: "https://platform.claude.com/docs/en/build-with-claude/thinking"}
last_verified: 2026-12-25
questions:
  - id: q-reasoning-models-1
    type: multiple_choice
    prompt: "A provider's reasoning model uses hidden reasoning tokens before it answers. Which statement matches how such tokens are handled in OpenAI's documentation?"
    options:
      - "They are free, and they never use up space in the context window"
      - "They are not shown by the API, yet they take up context-window space and are billed as output tokens"
      - "They are returned in full in every response so you can audit them"
      - "They are only used when you set the temperature to 0"
    correct: 1
  - id: q-reasoning-models-2
    type: fill_blank
    prompt: "If you cap output tokens too low, a reasoning model can spend the whole cap on ___ and return no visible answer."
    accepted: ["reasoning", "thinking", "reasoning tokens", "thinking tokens", "its reasoning", "its thinking"]
  - id: q-reasoning-models-3
    type: match_pairs
    prompt: "Match each reasoning-model setting or behaviour to what it means."
    pairs:
      - ["Lower reasoning effort", "Favours speed and fewer tokens"]
      - ["Higher reasoning effort", "More thorough thinking, with more latency and cost"]
      - ["An output-token limit", "Caps hidden reasoning and the visible answer together"]
      - ["Reasoning tokens", "Billed as output tokens even when not shown"]
---
A **reasoning model** is a language model that does its chain-of-thought work itself, before it writes the answer. Instead of relying on you to prompt "think step by step", it produces **reasoning tokens** (also called thinking) first, then the reply. Providers say this helps most on multi-step jobs such as debugging, planning, analysis and agent workflows.

## What changes for you

- **Hidden work costs tokens.** In OpenAI's API the reasoning tokens are not visible, but they occupy context-window space and are billed as output tokens. The response's usage data reports how many were used.
- **A depth dial.** Many APIs expose an *effort* setting. Lower effort favours speed and fewer tokens; higher effort thinks more thoroughly. Some models also adapt, thinking little on easy requests. Claude's docs describe an adaptive mode where the model decides how much to think; an older style set a fixed token budget instead. Names and supported values differ by provider and model, so read the current docs.
- **You may not get the raw thinking.** Claude returns thinking in separate blocks that hold a summary or no text, never the raw thinking, so treat them as a hint, not a transcript.
- **Thinking is not a source of facts.** Claude's docs note that thinking does not add facts; the model still works from your prompt, tool results and training. Ground answers as you would anyway.

## Pseudo-request

```text
model: <a reasoning-capable model>
reasoning effort: low | medium | high   # provider-specific name
max output tokens: generous             # must cover thinking AND the answer
```

## Common mistake

Setting a tight `max_tokens` or output cap as if only the visible answer counted. Thinking counts toward the limit, so a hard problem can hit the cap while still reasoning. OpenAI documents that this can return an incomplete response with no visible text while you are still billed for input and reasoning tokens. Leave room, and choose effort by measuring on your own tasks: OpenAI suggests the lowest settings for latency-critical work such as classification or fast retrieval, where heavy reasoning may not pay off.
