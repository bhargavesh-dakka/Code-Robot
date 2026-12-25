---
id: token-estimation
world: llms
title: Token Estimation
prerequisites: [token-pricing]
difficulty: intermediate
lab: null
sources:
  - {title: "OpenAI docs: Key concepts (tokens)", url: "https://developers.openai.com/api/docs/concepts"}
  - {title: "OpenAI Cookbook: How to count tokens with tiktoken", url: "https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken"}
  - {title: "Claude docs: Token counting", url: "https://platform.claude.com/docs/en/build-with-claude/token-counting"}
last_verified: 2026-12-25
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
---
**Token estimation** means working out how many tokens a piece of text or a request will use *before* you send it. You need it to predict cost (see Token Pricing), to make sure the input fits in the context window, and to decide whether to trim or route a request.

## Three levels of accuracy

1. **Rule of thumb.** OpenAI's docs give, for English text, about 4 characters or 0.75 words per token. Good for napkin maths: a 12,000-character English document is roughly 3,000 tokens.
2. **A tokenizer library.** For models whose tokenizer is published, count exactly on your own machine. OpenAI's cookbook shows `tiktoken`: encode the string and take the length of the list of token ids.
3. **The provider's counting endpoint.** Claude's API has a token counting endpoint that accepts the same inputs as a message (system prompt, tools, images, PDFs) and returns the input token total.

```python
import tiktoken
enc = tiktoken.get_encoding("o200k_base")   # pick the encoding that matches your model
n_tokens = len(enc.encode("tiktoken is great!"))
```

## Why a single ratio is not enough

- **Different tokenizers, different counts.** OpenAI's cookbook compares encodings: the same string can give different counts under different encodings. Claude's docs say newer Claude models produce roughly 30% more tokens for the same text and tell you to recount against the model you will use rather than reuse old counts.
- **Language and content matter.** The cookbook notes that in some languages tokens can be shorter than one character, and its comparisons show a nine-character Japanese phrase taking between 8 and 14 tokens depending on the encoding. The 4-characters rule is for English.
- **Counts can be approximate.** Claude's docs call their count an estimate that can differ slightly from actual usage.

## Budgeting a request

The prompt and the generated output together must fit within the model's maximum context length (OpenAI's concepts page says so). So estimate: input tokens (system prompt + tool definitions + history + retrieved text + new question) plus the most output you allow. If it will not fit, trim, summarize, or choose a model with a larger window.

## Common mistake

Counting only the user's text, or using one vendor's tokenizer for another vendor's model. Count the whole request, with the target model's own counter, and treat any estimate as a close guide rather than a guarantee: after the call, the response's usage numbers are the truth.
