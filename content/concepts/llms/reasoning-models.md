---
id: reasoning-models
world: llms
title: Reasoning Models
prerequisites: [chain-of-thought]
difficulty: intermediate
lab: reasoning-models-lab
sources:
  - {title: "OpenAI: Reasoning models", url: "https://developers.openai.com/api/docs/guides/reasoning"}
  - {title: "Claude docs: Thinking", url: "https://platform.claude.com/docs/en/build-with-claude/thinking"}
  - {title: "Claude docs: Thinking pricing", url: "https://platform.claude.com/docs/en/build-with-claude/thinking/pricing"}
last_verified: 2026-12-28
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
  - id: q-reasoning-models-4
    type: ordering
    prompt: "Order what happens in the simple case, with no interleaved thinking, when a reasoning model handles a request."
    items:
      - "The model reads your prompt"
      - "It generates reasoning tokens to work through the problem"
      - "It generates the visible answer"
      - "The usage report counts the reasoning tokens as part of the output tokens"
---
## What it is

A **reasoning model** is a language model that works through a problem **before** it writes its answer. It does this with **reasoning tokens** (OpenAI's term) or **thinking tokens** (Anthropic's term): extra text, produced step by step, that the model uses to plan, try approaches, check results and drop ideas that fail. Only after that does it write the answer you read.

This is the built-in version of chain-of-thought prompting. With chain of thought you ask for the steps in the prompt. With a reasoning model, the thinking happens by default or through a setting, and the provider's API usually keeps it apart from the answer text.

## Why it matters

Reasoning helps on harder, multi-step work such as debugging, analysis, multi-step coding and agent workflows that call tools. OpenAI describes reasoning models as good at planning, using tools, inspecting alternatives and recovering from ambiguity. Anthropic adds that thinking does not add facts: the model still works from your prompt, tool results and training.

The catch is that thinking is **real output**. It costs money and time even if you never see it, and it can fill your token cap. Developers who ignore this meet two surprises: a bill larger than the visible answer suggests, and answers that come back empty or cut off.

## When to use it

Use a reasoning model or a higher reasoning setting when:

- the task has several dependent steps or needs planning;
- being right matters more than being fast;
- the model will call tools and must decide what to do between calls.

Prefer a lower setting or a non-reasoning model for latency-critical, simple or high-volume jobs such as short classification or field extraction. OpenAI's guide says to use its `xhigh` effort level only when your own evals show a clear benefit that justifies the extra latency and cost.

## How it works

For one request:

1. The model reads the prompt.
2. It generates **reasoning tokens**. Depending on the provider these are hidden, summarised or only partly returned.
3. It generates the **visible answer** tokens. Some models can also interleave: write some output, think again, call a tool, and continue.
4. The usage report adds everything up.

Four facts to remember from the providers' documentation:

- **Hidden does not mean free.** Anthropic says thinking has no separate price: those tokens are billed as output tokens whether or not the response shows them. OpenAI says reasoning tokens are not visible through the API but still occupy context-window space and are billed as output tokens.
- **You can see the count.** OpenAI reports reasoning tokens under `output_tokens_details`; Anthropic reports `thinking_tokens` inside `output_tokens_details`. Both are part of the output total.
- **The output limit covers both.** OpenAI's `max_output_tokens` and Anthropic's `max_tokens` limit reasoning and visible text together.
- **Running out is an outcome, not a crash.** If generation hits the limit, OpenAI returns a response whose status is `incomplete` with reason `max_output_tokens`, possibly before any visible text exists. You then pay for input and reasoning but get no answer.

## Types and variants

| Control | What it does | Trade-off |
|---|---|---|
| Reasoning effort (OpenAI) | Guides how much to think; lower favours speed and fewer tokens, higher thinks more completely | More thinking means more latency and cost |
| Effort or adaptive thinking (Anthropic) | The model decides how much to think; a lower effort level makes it think less often and for less time | Hard tasks can lose quality, so compare levels on your prompts |
| Output-token cap | Hard limit on reasoning plus answer | Too low gives truncation or an empty answer |
| Showing reasoning | Some APIs can return a summary of the thinking | Anthropic notes a summary costs the same as hiding it |

The available values and defaults differ by provider and by model and change over time, so read the current docs for the model you use.

## Worked example

Take the usage record shown in OpenAI's reasoning guide:

```json
{ "input_tokens": 75,
  "output_tokens": 1186,
  "output_tokens_details": { "reasoning_tokens": 1024 },
  "total_tokens": 1261 }
```

Check the arithmetic: 75 + 1,186 = 1,261 total tokens, and 1,186 - 1,024 = 162 output tokens were not reasoning tokens. So most of the output was reasoning, and all 1,186 count as output tokens for billing.

Now a **toy** limit-setting case with invented numbers. Suppose a task needs about 900 reasoning tokens and a 300-token answer, but you set the output cap to 1,000. Reasoning comes first and uses 900. Only 100 tokens remain, so the answer is cut off after 100 tokens and the request is incomplete. If reasoning had needed 1,000 or more, there would be no visible answer at all. The fix is a bigger cap: this task needs at least 1,200, and with 25% headroom you would set 1,500. The lab on the right lets you code this budget logic.

## Common mistakes

- **Setting a tight output cap.** Reasoning shares the cap with the answer, so leave generous headroom and check for incomplete responses.
- **Assuming hidden reasoning is free or does not count toward the context window.** It is billed as output and, in OpenAI's case, uses context space.
- **Always choosing the highest effort.** Measure; higher effort adds latency and cost.
- **Adding "think step by step" by reflex.** A reasoning model already thinks; test whether the extra instruction helps.
- **Treating the visible summary as the full reasoning.** In Anthropic's API a thinking block holds a summary or no text, not the raw thinking.

## Key takeaways

- Reasoning models spend extra tokens thinking before they answer.
- Reasoning tokens are billed as output tokens and count toward the output limit, even when hidden.
- A low output cap can leave you with a truncated or empty answer and a bill.
- Effort settings trade quality against latency and cost; tune them against your own evals.
- Read the usage fields to see how many tokens went to reasoning.
