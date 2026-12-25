---
id: self-attention
world: llms
title: Self-Attention
prerequisites: [transformer-architecture]
difficulty: intermediate
lab: null
sources:
  - {title: "Vaswani et al.: Attention Is All You Need (arXiv 1706.03762)", url: "https://arxiv.org/abs/1706.03762"}
  - {title: "Hugging Face LLM Course: Transformer Architectures", url: "https://huggingface.co/learn/llm-course/chapter1/6"}
last_verified: 2026-12-25
questions:
  - id: q-self-attention-1
    type: fill_blank
    prompt: "An attention layer's output for a position is a weighted sum of the ___ vectors."
    accepted: [value, values, "value vectors", "value vector"]
  - id: q-self-attention-2
    type: multiple_choice
    prompt: "A decoder-only model is generating text. How does it stop a position from using tokens that come later in the sequence?"
    options:
      - "It deletes the later tokens from the model's vocabulary"
      - "It runs attention twice and averages the two results"
      - "It shrinks the embeddings of tokens that come later"
      - "It masks those links before the softmax, so they get no weight"
    correct: 3
  - id: q-self-attention-3
    type: ordering
    prompt: "Order the steps of scaled dot-product attention for one query."
    items:
      - "Compare the query with every key using dot products"
      - "Divide the scores by the square root of the key size"
      - "Apply softmax to turn the scores into weights"
      - "Add up the value vectors using those weights"
  - id: q-self-attention-4
    type: multiple_choice
    prompt: "A sequence becomes twice as long. Roughly how does the work of one self-attention layer change?"
    options:
      - "It stays about the same"
      - "It roughly quadruples"
      - "It roughly doubles"
      - "It roughly halves"
    correct: 1
---
**Self-attention** is the operation that lets each token in a sequence gather information from the other tokens in the same sequence. It is the core of the Transformer layer.

## Why it matters

Meaning depends on context. In a translation example from the Hugging Face course, translating "like" correctly requires looking at "You", and translating "this" requires looking at "course". Self-attention is how a model makes those connections. Because every position is connected to every other in one step, long-range links do not have to pass through many intermediate steps, which the original paper gives as a reason for preferring it over recurrent layers.

## How it works

For each token the layer builds three vectors from its embedding using learned weights: a **query**, a **key** and a **value**. A helpful analogy (ours, not the paper's) is a search: the query is what this token is looking for, each key describes what a token offers, and each value is the information it passes along.

For one query, scaled dot-product attention does this:

1. Take the dot product of the query with every key. High score means a good match.
2. Divide by the square root of the key size. The paper suspects that without this, large dot products push the softmax into regions with tiny gradients.
3. Apply **softmax**, which turns the scores into weights that are positive and add up to 1.
4. Return the **weighted sum of the values**.

```text
scores  (illustrative): [2.0, 0.5, 0.1]
weights (illustrative): [0.72, 0.16, 0.12]
output = 0.72*value1 + 0.16*value2 + 0.12*value3
```

It is called *self*-attention because queries, keys and values all come from the same sequence. **Multi-head attention** runs several of these in parallel with different learned projections, so the model can look for different kinds of relationships at the same time.

In a decoder, self-attention is **masked**: scores for later positions are set to minus infinity before the softmax, so a token can only use itself and earlier tokens. This keeps generation honest, since the future is not known yet.

## A trade-off

Every position is compared with every other, so the work per layer grows with the square of the sequence length. That is why very long inputs are costly and why many techniques try to make attention cheaper.
