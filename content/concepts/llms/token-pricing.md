---
id: token-pricing
world: llms
title: Token Pricing
prerequisites: [tokenization]
difficulty: beginner
lab: token-pricing-lab
sources:
  - {title: "Claude docs: Pricing", url: "https://platform.claude.com/docs/en/about-claude/pricing"}
  - {title: "OpenAI docs: Pricing", url: "https://developers.openai.com/api/docs/pricing"}
  - {title: "Claude docs: Thinking pricing", url: "https://platform.claude.com/docs/en/build-with-claude/thinking/pricing"}
  - {title: "OpenAI docs: Prompt caching", url: "https://developers.openai.com/api/docs/guides/prompt-caching"}
last_verified: 2026-12-28
questions:
  - id: q-token-pricing-1
    type: multiple_choice
    prompt: "Illustrative rates: input costs $1 per million tokens and output costs $5 per million tokens. A request uses 10,000 input tokens and 1,000 output tokens. What does it cost?"
    options:
      - "$0.006"
      - "$0.011"
      - "$0.015"
      - "$0.060"
    correct: 2
  - id: q-token-pricing-2
    type: fill_blank
    prompt: "API prices are usually quoted per ___ tokens (for example, dollars per MTok)."
    accepted: [million, "1 million", one million, 1m, "1,000,000", "1000000"]
  - id: q-token-pricing-3
    type: multiple_choice
    prompt: "In a chat app, the cost of each new turn tends to rise as the conversation grows. Why?"
    options:
      - "Earlier turns are sent again as input, so every request contains more tokens"
      - "Output tokens become more expensive after the first turn"
      - "The tokenizer charges more for later messages"
      - "Providers raise the price per token during long chats"
    correct: 0
  - id: q-token-pricing-4
    type: match_pairs
    prompt: "Match each kind of token to how it is billed."
    pairs:
      - ["Input tokens", "Everything you send: system prompt, tools, documents, history and the new message"]
      - ["Output tokens", "What the model generates; on Claude this includes thinking tokens"]
      - ["Cache-read tokens", "A reused prompt prefix, billed at its own rate instead of the normal input rate"]
---
## What it is

**Token pricing** is how most LLM APIs charge you: by the number of **tokens** processed (the small text pieces a model reads and writes, see the Tokenization lesson), not by requests or minutes. If you can count tokens, you can predict cost.

Key terms:

- **Input tokens:** everything you send to the model.
- **Output tokens:** everything the model generates in reply.
- **Rate:** the price per unit, quoted per **million tokens** (shown as "MTok" or "per 1M tokens").
- **Cached input:** input tokens served from a prompt cache, billed at a separate rate.

## Why it matters

Cost scales with tokens, so small design choices multiply. A long system prompt repeated on every request, a chat that resends its history, or a model that "thinks" at length can each dominate a bill. Teams that only look at the visible question and answer under-estimate their spend, sometimes by a large factor.

Knowing the formula lets you budget before launch, compare models fairly, and see which optimization (shorter prompts, caching, a cheaper model) will actually help.

## When to use it

Work through the arithmetic when you:

- plan a feature and need a monthly estimate;
- choose between models (see Model Selection);
- debug a surprising invoice;
- decide whether caching or trimming history is worth the effort.

For quick experiments on a free tier or with tiny prompts you can ignore it, but still glance at the usage numbers.

## How it works

Providers list separate rates for input and output, and the cost of a request is:

```text
cost = input_tokens  x input_rate  / 1,000,000
     + output_tokens x output_rate / 1,000,000
```

For the text models in the pricing tables we read from both Claude and OpenAI, output tokens cost more per token than input tokens, so a long answer can cost more than a long prompt. Exact rates differ by model and change over time, so read the provider's current pricing page.

What counts as **input** is everything sent, not just the latest message: system prompt, tool definitions, retrieved documents and the conversation history. A chat resends history each turn, so each turn's input is larger than the last.

After each call, the response carries a usage object with the real token counts. Compute cost from that, not from a guess.

## Types and variants

Besides plain input and output, pricing pages show other lines:

| Line | What to know |
|---|---|
| Cached input | Reused prompt prefix, billed at a lower read rate. Writing an entry can cost more than ordinary input on some providers. See Prompt Caching |
| Thinking or reasoning tokens | Claude's docs say thinking has no separate price: those tokens are billed as output, even if the response does not show them. Thinking blocks kept in later turns count as input |
| Long-prompt tiers | Some models use higher rates once a request passes a stated size; both vendors we read list this for some models |
| Other modes | Batch processing and faster processing modes have their own rates |
| Tokenizer differences | The same text can be a different number of tokens on different models. Claude's pricing page says its newer tokenizer (Claude 4.7 and later) produces about 30% more tokens for the same text than earlier models, with the exact increase depending on the content |

## Worked example

Illustrative rates (made up): **$2 per million input tokens** and **$10 per million output tokens**.

**One request.** 2,000 input and 500 output tokens:

```text
2,000 x 2 / 1,000,000 = 0.004
  500 x 10 / 1,000,000 = 0.005
total                  = $0.009
```

**With thinking.** The same prompt, but the model thinks for 3,000 tokens before a 500-token answer. Thinking is billed as output: 3,500 output tokens, so 0.004 + 0.035 = **$0.039**, more than four times as much. Claude's thinking page uses the same shape of example.

**A 3-turn chat.** A 1,000-token system prompt; the user writes 200, 150 and 100 tokens, the assistant replies with 400, 300 and 500.

| Turn | Input sent | Output |
|---|---|---|
| 1 | 1,000 + 200 = 1,200 | 400 |
| 2 | 1,000 + (200 + 400) + 150 = 1,750 | 300 |
| 3 | 1,000 + (200 + 400 + 150 + 300) + 100 = 2,150 | 500 |

Total input is 5,100 tokens although the user only typed 450. Total output is 1,200. Cost: 5,100 x 2 / 1,000,000 + 1,200 x 10 / 1,000,000 = 0.0102 + 0.012 = **$0.0222**. The sandbox lab has you build this calculator, including cache rates.

## Common mistakes

- **Counting only the visible text.** System prompts, tool schemas, resent history and reasoning tokens are billed too.
- **Mixing up units.** Rates are per million tokens, not per thousand.
- **Assuming one tokenizer.** Another model may turn the same text into more or fewer tokens, so recount when you switch.
- **Hard-coding prices.** They change; keep rates in configuration and re-check them.
- **Ignoring output length.** Output is usually the pricier side; cap it with a maximum-token setting.

## Key takeaways

- Cost = input tokens x input rate + output tokens x output rate, with rates quoted per million tokens.
- Input includes everything you send, so chat cost per turn grows as history grows.
- Cached input, thinking tokens, long-prompt tiers and special modes add their own lines; read the current pricing page.
- Use the usage numbers from each response to compute your real cost.
