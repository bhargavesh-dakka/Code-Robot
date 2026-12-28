---
id: kv-cache
world: llms
title: KV Cache
prerequisites: [self-attention, context-windows]
difficulty: advanced
lab: kv-cache-lab
sources:
  - {title: "Hugging Face Transformers: How caching works", url: "https://huggingface.co/docs/transformers/cache_explanation"}
  - {title: "Hugging Face Transformers: Cache strategies", url: "https://huggingface.co/docs/transformers/kv_cache"}
  - {title: "OpenAI docs: Prompt caching (what is the prompt cache)", url: "https://developers.openai.com/api/docs/guides/prompt-caching"}
last_verified: 2026-12-28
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
## What it is

An LLM writes its answer **one token at a time**: it predicts a token, appends it to the text, then predicts the next one. This is called **autoregressive** generation. Each new prediction depends on all the tokens that came before.

Inside each attention layer, every token is turned into three vectors: a **query** (what this token is looking for), a **key** (what this token offers to others) and a **value** (the information it passes on). Attention compares the newest token's query with the keys of all earlier tokens and mixes their values.

A **KV cache** (key-value cache) saves the keys and values that were already computed for earlier tokens, so later steps reuse them instead of computing them again. It is used at **inference** time (when the model generates). Hugging Face's docs warn that enabling caching during training can cause unexpected errors.

## Why it matters

Without a cache, predicting token 1,001 means redoing the key and value computations for tokens 1 to 1,000, then doing the same again for token 1,002. The work repeated at every step grows as the text grows.

A causal model (one where a token may only look at earlier tokens) never changes an earlier token's keys and values when new tokens arrive. That is why they are safe to store. The cache turns "recompute everything each step" into "compute only the new token's key and value, then append them".

The price is **memory**. The stored keys and values must stay available for the whole generation, and they grow with every token. For long contexts or many simultaneous requests, this memory adds up, so you have to budget for it.

## When to use it

You rarely turn it on yourself. Text-generation libraries commonly enable it by default (in Hugging Face Transformers the default cache grows as tokens are added, and `use_cache=False` switches caching off in `generate()`). You care about it when you:

- **size hardware**: cache memory grows with context length and with the number of requests served at once;
- **explain cost of long contexts**: every extra token in the context adds cache memory, on top of the compute it needs;
- **understand prompt caching**: provider features that reuse work across requests rest on the same stored states;
- **choose a cache type** when self-hosting a model, for example to save memory.

You would disable it only for debugging or when a specific workflow requires it.

## How it works

For one decoding step with a cache, per layer:

1. Compute the query, key and value for the **newest token only**.
2. **Append** the new key and value to that layer's cache.
3. Compute attention for the new token against **all** cached keys and values, including the new one.
4. Use the result to predict the next token.

Caching is done **per layer**. In Hugging Face Transformers the cache is a list of layers, and each layer holds a key tensor and a value tensor of shape `[batch_size, num_heads, seq_len, head_dim]`. The attention step is still performed over the whole history; what is saved is recomputing the keys and values for it. The docs describe per-step attention cost as growing **linearly** with sequence length with a cache, versus **quadratically** without.

## Types and variants

Hugging Face lists several cache layouts that trade speed against memory:

| Cache | Idea | Trade-off |
|---|---|---|
| Dynamic | Grows as tokens are added (the default) | Flexible, but its changing size prevents some compiler optimisations |
| Static | Pre-allocates a fixed maximum size | Works with `torch.compile`, but wastes attention work on unused slots and uses more memory |
| Quantized | Stores the cached values in a smaller number format | Lowest expected memory use |
| Sliding window | Layers that only attend to a recent window stop growing at the window size | Caps memory, but older tokens are no longer available to those layers |

At the API level there is also **prompt caching**. OpenAI's documentation explains that when it processes a prompt the model computes key-value states, and prompt caching keeps those states for a reusable **prefix** (the unchanged tokens at the start of a prompt). A later request with the same prefix can skip recomputing them; new tokens after the prefix are still processed. It stores KV tensors, not the tokens themselves. See the Prompt Caching lesson for how to use it.

## Worked example

Count how many token positions need their keys and values computed. Take a prompt of 4 tokens and generate 3 new tokens. Each step feeds the model the current text and produces one new token.

| Step | Without cache computes | With cache computes |
|---|---|---|
| 1 (read the 4-token prompt) | 4 | 4 |
| 2 (prompt + 1 new token) | 5 | 1 |
| 3 (prompt + 2 new tokens) | 6 | 1 |
| **Total** | **15** | **6** |

The general formulas, for a prompt of `p` tokens and `g` generated tokens, are `g*p + g*(g-1)/2` without a cache and `p + g - 1` with one. With `p = 1000` and `g = 200` that is 219,900 versus 1,199.

Now the memory side. Each cached token needs one key and one value vector per layer, per head. For a **made-up** model with 32 layers, 8 key-value heads, head size 128 and 2 bytes per number, one token costs `2 x 32 x 8 x 128 x 2 = 131,072` bytes (128 KiB). A 1,000-token context therefore needs about 131 million bytes (125 MiB) of cache, per sequence. These numbers illustrate scale, not any real model. The lab on the right lets you simulate both counts.

## Common mistakes

- **Thinking the cache stores text or answers.** It stores keys and values from the attention layers.
- **Thinking the cache removes attention.** The new token still attends to every earlier token; only recomputation is avoided.
- **Forgetting that memory grows with length.** A long context is not only a token-limit question; it also takes GPU memory.
- **Confusing the two caches.** The KV cache lives inside one generation. Provider prompt caching reuses stored prefix states across requests and only matches when the prefix is identical.
- **Assuming the cache is always on or always safe.** It is for inference, not training, and you can switch it off with a setting such as `use_cache=False`.

## Key takeaways

- A KV cache stores each layer's keys and values for tokens already processed, so each new step computes them only for the newest token.
- It trades memory for speed, and the memory grows with sequence length.
- Attention itself still covers the full history on every step.
- Cache layouts (dynamic, static, quantized, sliding window) trade speed against memory.
- Provider prompt caching reuses saved key-value states for an identical prompt prefix.
