---
id: token-pricing
world: llms
title: Token Pricing
prerequisites: [tokenization]
difficulty: beginner
lab: null
sources:
  - {title: "Claude docs: Pricing", url: "https://platform.claude.com/docs/en/about-claude/pricing"}
  - {title: "OpenAI docs: Pricing", url: "https://developers.openai.com/api/docs/pricing"}
  - {title: "Claude docs: Thinking pricing", url: "https://platform.claude.com/docs/en/build-with-claude/thinking/pricing"}
last_verified: 2026-12-25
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
---
**Token pricing** is how most LLM APIs bill you: by the number of tokens processed, not by requests or minutes. If you can count tokens, you can predict cost.

## The basic formula

Providers publish rates per million tokens, and input and output are priced separately:

```text
cost = input_tokens x input_rate + output_tokens x output_rate
       (each rate is per 1,000,000 tokens)
```

Worked example with made-up rates (illustrative only): input $2 per million, output $10 per million. A request with 2,000 input tokens and 500 output tokens costs 0.004 + 0.005 = $0.009.

In the pricing tables from both Claude and OpenAI that we checked, output tokens were priced higher than input tokens, so a long answer can cost more than a long prompt of similar size. Exact rates differ by model and change over time, so always read the provider's current pricing page.

## Other price lines you will see

- **Cached input:** tokens read from a prompt cache are billed at a lower rate, and writing a cache entry can cost more than ordinary input on some providers (see Prompt Caching).
- **Reasoning or thinking tokens:** Claude's docs say thinking has no separate price; those tokens are billed as output, even when the response does not show them.
- **Long-prompt tiers and discounts:** some models have different rates for very long prompts, and both vendors list other modes (such as batch) with different rates.
- **Different tokenizers:** the same text can become more or fewer tokens on different models. Claude's pricing page notes that newer Claude models produce roughly 30% more tokens for the same text than older ones.

## What counts as input

Everything sent, not just the user's latest message: the system prompt, tool definitions, retrieved documents, and the conversation history. In a chat, history is resent each turn, so cost per turn grows as the conversation does. Summarizing or trimming old turns, or using caching, are the usual ways to control that.

## Common mistake

Estimating cost from the visible question and answer only. Hidden parts (a long system prompt, tool schemas, resent history, reasoning tokens) are billed too. Check the `usage` object returned with each response and compute your real cost from it rather than guessing.
