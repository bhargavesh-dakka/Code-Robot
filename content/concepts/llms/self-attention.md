---
id: self-attention
world: llms
title: Self-Attention
prerequisites: [transformer-architecture]
difficulty: intermediate
lab: self-attention-lab
sources:
  - {title: "Vaswani et al.: Attention Is All You Need (arXiv 1706.03762)", url: "https://arxiv.org/abs/1706.03762"}
  - {title: "Vaswani et al.: Attention Is All You Need (HTML version, sections 3.2 and 4)", url: "https://arxiv.org/html/1706.03762v7"}
  - {title: "Hugging Face LLM Course: How do Transformers work?", url: "https://huggingface.co/learn/llm-course/chapter1/4"}
  - {title: "Hugging Face LLM Course: Transformer Architectures", url: "https://huggingface.co/learn/llm-course/chapter1/6"}
last_verified: 2026-12-28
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
## What it is

**Self-attention** is the operation that lets each token in a sequence gather information from the other tokens of the same sequence. It is the core of every Transformer layer.

It rests on three kinds of vectors (lists of numbers), all made from the layer's input by learned weights:

- A **query** describes what one token is looking for.
- A **key** describes what a token offers to be matched against.
- A **value** is the information a token passes on when it is picked.

The query-key-value names are a search analogy; the paper defines attention simply as mapping a query and a set of key-value pairs to an output that is a weighted sum of the values.

It is called *self*-attention because the queries, keys and values all come from the same place, the previous layer's output for the same sequence.

## Why it matters

The meaning of a word depends on its neighbours. In the Hugging Face course's translation example, translating "like" needs the word "You", and translating "this" needs the word "course". Self-attention is how the model makes such links.

It also shortens the path between distant words. In the paper's comparison, a self-attention layer connects all positions with a constant number of sequential steps, whereas a recurrent layer needs a number of steps proportional to the sequence length. Shorter paths make long-range relationships easier to learn.

## When to use it

You do not choose whether to use self-attention; it is inside the models you call. You need to understand it when you:

- read about **context limits** and ask why long inputs get expensive;
- debug **masking**, for example why a generating model cannot see future tokens;
- compare model variants that change the attention pattern or the number of heads;
- study the **KV cache** (a later lesson), which is built around the keys and values.

## How it works

For one query, **scaled dot-product attention** does four things:

1. **Score.** Take the dot product of the query with every key. A larger dot product means a better match.
2. **Scale.** Divide each score by the square root of the key size, `sqrt(d_k)`. The paper's reasoning: when keys are long, dot products grow large, which pushes the softmax into regions with extremely small gradients, so scaling counteracts that.
3. **Normalise.** Apply **softmax**, which turns the scores into weights that are positive and add up to 1.
4. **Mix.** Output the sum of the value vectors, each multiplied by its weight.

In matrix form for all queries at once: `softmax(Q K^T / sqrt(d_k)) V`.

**Masking.** For text generation a token must not use later tokens. The paper blocks those links by setting their scores to minus infinity just before the softmax, so they receive weight zero. The surviving weights are still normalised to add up to 1.

**Multi-head attention.** Instead of one attention, the model projects the inputs several times with different learned projections, runs attention on each in parallel, joins the results and projects again. The paper says this lets the model attend to information from different representation subspaces at different positions.

## Types and variants

| Variant | Where queries come from | Where keys and values come from | Mask |
|---|---|---|---|
| Self-attention in an encoder | The layer's own input | The same input | None; every position sees all |
| Masked self-attention in a decoder | The layer's own input | The same input | Only the current and earlier positions |
| Encoder-decoder (cross) attention | The decoder | The encoder's output | None over the input |

Other refinements keep the same idea but save work, such as local attention that only looks at a window of nearby positions. The Hugging Face course notes this is one way to handle longer inputs, because standard attention cost grows with the square of the sequence length.

## Worked example

Toy numbers, chosen only for practice. One query `[1, 0]`, two keys `[[1, 0], [0, 1]]` (so `d_k = 2`), and two values `[[10, 0], [0, 20]]`.

```text
scores        = [1*1+0*0, 1*0+0*1] = [1, 0]
scaled        = [1, 0] / sqrt(2)   = [0.7071, 0]
softmax       = [0.670, 0.330]
output        = 0.670*[10, 0] + 0.330*[0, 20] = [6.70, 6.60]
```

The query is closer to the first key, so the first value gets more weight. Without the scaling step the weights would be `[0.731, 0.269]`, which is more extreme; with long keys the effect is much larger.

If the same query were allowed to see only the first position (a mask on the second), the weights would be `[1, 0]` and the output would be exactly the first value, `[10, 0]`.

**Cost:** the scores form a table with one entry per pair of positions, so a sequence twice as long has about four times as many entries. This is the quadratic cost that the paper lists as `O(n^2 * d)` per layer.

## Common mistakes

- **Thinking the mask edits the data.** A mask only changes the scores just before the softmax. The token vectors themselves are untouched.
- **Forgetting the scale factor** when implementing it: without `sqrt(d_k)` the softmax can saturate for long vectors.
- **Forgetting that softmax needs a stable form.** With very large scores, computing `exp` directly can overflow. Subtracting the largest score first gives the same weights safely.
- **Assuming linear cost.** Doubling the length roughly quadruples the attention work per layer.
- **Mixing up the roles.** Weights are computed from queries and keys; the output is built only from values.

## Key takeaways

- Self-attention scores every token against every other, turns the scores into weights with softmax, and returns a weighted sum of value vectors.
- Dividing by `sqrt(d_k)` keeps the softmax out of regions with tiny gradients.
- A mask before the softmax gives blocked positions zero weight; decoders use it to hide the future.
- Multi-head attention runs several attention computations in parallel.
- Attention work per layer grows with the square of the sequence length.
