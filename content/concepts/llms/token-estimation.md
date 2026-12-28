---
id: token-estimation
world: llms
title: Token Estimation
prerequisites: [token-pricing]
difficulty: intermediate
lab: token-estimation-lab
sources:
  - {title: "OpenAI docs: Key concepts (tokens)", url: "https://developers.openai.com/api/docs/concepts"}
  - {title: "OpenAI Cookbook: How to count tokens with tiktoken", url: "https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken"}
  - {title: "Claude docs: Token counting", url: "https://platform.claude.com/docs/en/build-with-claude/token-counting"}
last_verified: 2026-12-28
questions:
  - id: q-token-estimation-1
    type: multiple_choice
    prompt: "Using the rough English rule of thumb of about 4 characters per token, about how many tokens is a 12,000-character English document?"
    options:
      - "About 300"
      - "About 3,000"
      - "About 12,000"
      - "About 48,000"
    correct: 1
  - id: q-token-estimation-2
    type: fill_blank
    prompt: "For an accurate count, use the ___ of the exact model you plan to call, because different models split text differently."
    accepted: [tokenizer, tokenizers, tokenizer library, token counter]
  - id: q-token-estimation-3
    type: match_pairs
    prompt: "Match each situation to the best way to count tokens."
    pairs:
      - ["A quick budget check on English text, no code needed", "A rule of thumb such as about 4 characters per token"]
      - ["Counting a Claude request that includes a system prompt and tools", "The provider's token counting endpoint"]
      - ["Counting locally for a model that uses an OpenAI encoding", "A tokenizer library such as tiktoken"]
  - id: q-token-estimation-4
    type: multiple_choice
    prompt: "You have two rough estimates of a prompt's size and must decide whether it fits in the context window. Which is the safer one to use?"
    options:
      - "The smaller estimate, because it leaves more room"
      - "The average of the two, because errors cancel out"
      - "The larger estimate, because underestimating can overflow the window"
      - "Neither, because estimates are never allowed"
    correct: 2
---
## What it is

**Token estimation** is working out how many **tokens** a piece of text or a whole request will use *before* you send it. A token is the small text piece a model reads and writes (see the Tokenization lesson). Estimation ranges from a quick rule of thumb to an exact count with the model's own tokenizer.

Key terms:

- **Heuristic:** a rough rule, such as "about 4 characters per token".
- **Tokenizer library:** code that splits text exactly as a model does, so you can count on your own machine.
- **Counting endpoint:** a provider API that returns the token total for a request.

## Why it matters

Tokens set cost (see Token Pricing) and limits. OpenAI's docs say the prompt and the generated output together must fit within the model's maximum context length. If you guess badly, a request may be rejected, an answer may be cut off, or a bill may surprise you.

## When to use it

- **Budget checks** before sending: does this prompt plus the answer I allow fit?
- **Cost forecasts** for a feature or batch job.
- **Splitting documents** into chunks of a target size.
- **Routing:** send long prompts to a model with a larger window.

For one short chat message you can skip it. For anything long, repeated or billed at scale, count.

## How it works

There are three levels, from cheapest to most exact:

1. **Rule of thumb.** For English text, OpenAI's docs give about 4 characters or 0.75 words per token. A 12,000-character English document is roughly 3,000 tokens. No code needed.
2. **Tokenizer library.** For models with a published tokenizer, encode the text and count the result. OpenAI's cookbook shows `tiktoken`: the number of tokens is the length of the list that `encode` returns.
3. **Provider counting endpoint.** Claude's API has an endpoint that accepts the same inputs as a message (system prompt, tools, images, PDFs) and returns the input token total.

```python
import tiktoken
enc = tiktoken.get_encoding("o200k_base")   # choose the encoding that matches your model
n_tokens = len(enc.encode("tiktoken is great!"))   # 6, per the cookbook
```

A request is more than the user's text. Count the whole thing: system prompt, tool definitions, history, retrieved passages and the new question, then add the most output you allow.

## Types and variants

| Method | Accuracy | Needs | Typical use |
|---|---|---|---|
| Characters / 4 | Rough, English only | Nothing | Napkin maths |
| Words / 0.75 | Rough, English only | Nothing | Napkin maths |
| Tokenizer library | Exact for that tokenizer | The right encoding | Local counting, chunking |
| Provider endpoint | Close, still an estimate | An API call | Whole requests with tools and files |

Claude's docs call their count an estimate that can differ slightly from actual usage and may include tokens the provider adds that you are not billed for. OpenAI's cookbook says its message-counting function gives an estimate, not a timeless guarantee, and requests using functions consume extra tokens.

## Worked example

Counts below come from the OpenAI cookbook (`o200k_base` encoding). Estimates apply the two rules: `ceil(characters / 4)` and `ceil(words / 0.75)`.

| Text | Chars | Words | Actual tokens | Chars / 4 | Words / 0.75 |
|---|---|---|---|---|---|
| `tiktoken is great!` | 18 | 3 | 6 | 5 (-17%) | 4 (-33%) |
| `antidisestablishmentarianism` | 28 | 1 | 6 | 7 (+17%) | 2 (-67%) |
| `2 + 2 = 4` | 9 | 5 | 7 | 3 (-57%) | 7 (0%) |
| `お誕生日おめでとう` | 9 | 1 | 8 | 3 (-62%) | 2 (-75%) |

Neither rule wins everywhere. Both are designed for ordinary English prose, and these are short, unusual or non-English strings, where they miss badly. The cookbook notes that in some languages tokens can be shorter than one character, and shows the same nine-character Japanese phrase taking between 8 and 14 tokens depending on the encoding.

When the answer decides whether a request fits, prefer the **larger** estimate: overestimating wastes a little room, underestimating can overflow the window. For a 500-character text of 100 words, chars / 4 gives 125 and words / 0.75 gives 134, so plan with 134. With a 200-token window and 66 tokens reserved for output, it just fits; reserve 67 and it does not. The sandbox lab builds these functions.

## Common mistakes

- **Using the English rule for other languages or code.** Measure with a real tokenizer.
- **Counting only the user's text.** The system prompt, tool schemas and history count too.
- **Using one vendor's tokenizer for another's model.** Different tokenizers give different counts, and Claude's docs say Claude 4.7 and later models produce about 30% more tokens for the same text than earlier ones (the exact increase depends on the content), so recount when you switch models.
- **Forgetting the output budget.** The reply counts against the same window.
- **Treating an estimate as exact.** After the call, the response's usage numbers are the truth.

## Key takeaways

- Estimate tokens before sending to check limits and forecast cost.
- Rules of thumb (about 4 characters or 0.75 words per token for English) are rough; tokenizer libraries and provider endpoints are better.
- Count the whole request plus the output you allow, using the target model's own tokenizer.
- When unsure, choose the larger estimate for limit checks.
