---
id: kv-cache
world: llms
title: KV Cache
prerequisites: [self-attention, context-windows]
difficulty: advanced
lab: null
sources:
  - {title: "Hugging Face Transformers: How caching works", url: "https://huggingface.co/docs/transformers/cache_explanation"}
  - {title: "Hugging Face Transformers: Cache strategies", url: "https://huggingface.co/docs/transformers/kv_cache"}
  - {title: "OpenAI docs: Prompt caching (what is the prompt cache)", url: "https://developers.openai.com/api/docs/guides/prompt-caching"}
last_verified: 2026-12-25
questions:
  - id: q-kv-cache-1
    type: multiple_choice
    prompt: "During generation with a KV cache, what is stored for the earlier tokens?"
    options:
      - "Their raw text"
      - "Their queries, keys and values"
      - "Their keys and values, per layer"
      - "Only the final output probabilities"
    correct: 2
  - id: q-kv-cache-2
    type: fill_blank
    prompt: "A KV cache saves computation, but it costs ___ that grows as the sequence gets longer."
    accepted: [memory, gpu memory, ram, vram]
  - id: q-kv-cache-3
    type: ordering
    prompt: "Order one decoding step when a KV cache is used."
    items:
      - "Compute the query, key and value for the newest token only"
      - "Combine the new key and value with the cached keys and values from earlier tokens"
      - "Compute attention for the new token over all the combined keys and values"
      - "Predict the next token"
  - id: q-kv-cache-4
    type: multiple_choice
    prompt: "How does the KV cache relate to provider-level prompt caching?"
    options:
      - "They are unrelated features"
      - "Prompt caching keeps the saved key-value states of a reusable prompt prefix so a later request can skip recomputing them"
      - "Prompt caching stores the generated answers and replays them"
      - "Prompt caching replaces attention with a lookup table"
    correct: 1
---
The **KV cache** is a store of the *key* and *value* vectors that attention layers computed for tokens already processed, so the model does not recompute them for every new token. It is what makes token-by-token generation practical. This lesson assumes you know self-attention: each token produces a query, a key and a value, and attention compares a query against keys to weight the values.

## The problem

An autoregressive model generates one token at a time, and each prediction depends on all earlier tokens. Without a cache, predicting token 1,001 means recomputing the keys and values for the previous 1,000 tokens, then token 1,002 repeats that again. Hugging Face's docs point out that this repeats the same matrix multiplications at every step.

## The idea

With causal attention a token cannot look at future tokens, so once a token has been processed, its key and value never change. Therefore they can be saved:

1. For the newest token, compute its query, key and value.
2. Append its key and value to the cache, which holds the keys and values of all earlier tokens (kept separately for every layer).
3. Attend from the new query over all cached keys and values, and predict the next token.

Only the newest token's query is needed at each step, which is why the cache holds keys and values but not queries. Hugging Face's table summarizes the effect: without a cache each step recomputes all previous keys and values and attention cost per step grows quadratically with sequence length; with a cache each step computes only the current ones and the per-step cost grows linearly, while the cache's memory grows linearly with the sequence.

## Trade-offs

- **Memory.** The cache grows with every token. This is one reason long contexts are expensive to serve.
- **Cache types.** In Transformers, the default dynamic cache grows as needed; a static cache pre-allocates a fixed size (friendlier to compilation but can waste attention work and memory on short sequences); a quantized cache saves memory. Models with sliding-window attention stop growing the cache at the window size on those layers.
- **Inference only.** Hugging Face warns that caching should be used for inference and may cause unexpected errors if enabled during training.

## Link to prompt caching

OpenAI's prompt caching docs describe the same thing at service level: the prompt cache stores key-value tensors for a reusable prefix, so a later request with that exact prefix can skip recomputing them. That is why prompt caching needs an identical prefix, since the saved states for a token depend on the tokens before it.

## Common mistake

Thinking the cache stores text or answers. It stores intermediate attention states. A standard cache speeds up generation without changing what the model computes (a quantized cache trades a little precision for memory).
