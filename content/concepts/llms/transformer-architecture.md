---
id: transformer-architecture
world: llms
title: Transformer Architecture
prerequisites: [tokenization]
difficulty: intermediate
lab: transformer-architecture-lab
sources:
  - {title: "Vaswani et al.: Attention Is All You Need (arXiv 1706.03762)", url: "https://arxiv.org/abs/1706.03762"}
  - {title: "Vaswani et al.: Attention Is All You Need (HTML version, sections 3 and 4)", url: "https://arxiv.org/html/1706.03762v7"}
  - {title: "Hugging Face LLM Course: How do Transformers work?", url: "https://huggingface.co/learn/llm-course/chapter1/4"}
  - {title: "Hugging Face LLM Course: Transformer Architectures", url: "https://huggingface.co/learn/llm-course/chapter1/6"}
last_verified: 2026-12-28
questions:
  - id: q-transformer-architecture-1
    type: multiple_choice
    prompt: "The Transformer has no recurrence and no convolution. How does it still know the order of the tokens?"
    options:
      - "Each layer processes tokens strictly left to right, one at a time"
      - "Position information is added to the token embeddings"
      - "The tokenizer sorts the tokens before the model sees them"
      - "Order is not needed because attention ignores position"
    correct: 1
  - id: q-transformer-architecture-2
    type: match_pairs
    prompt: "Match each Transformer variant with the kind of task it is typically used for."
    pairs:
      - ["Encoder-only", "Understanding a whole input, such as classification"]
      - ["Decoder-only", "Generating text one token at a time"]
      - ["Encoder-decoder", "Turning one sequence into another, such as translation"]
  - id: q-transformer-architecture-3
    type: fill_blank
    prompt: "Inside each Transformer layer, besides attention, there is a position-wise ___-forward network."
    accepted: [feed, feedforward, "feed forward", "feed-forward"]
  - id: q-transformer-architecture-4
    type: ordering
    prompt: "Order the main stages of a decoder-only language model predicting the next token."
    items:
      - "Tokens are turned into embedding vectors with position information"
      - "A stack of layers applies attention and feed-forward networks"
      - "A linear layer and softmax turn the result into next-token probabilities"
      - "One token is chosen from those probabilities"
---
## What it is

The **Transformer** is the neural-network design behind almost every modern large language model. It was introduced in the 2017 paper "Attention Is All You Need", which built it for machine translation. Before it, the best sequence models were **recurrent networks** (they read a sequence one step at a time) or **convolutional networks** (they look through small sliding windows). The Transformer dropped both and relied on one idea, **attention**: a layer in which every position can look directly at other positions and decide how much each one matters.

Key terms:

- **Embedding:** a list of numbers (a vector) that stands for a token. Its length is the model width, written `d_model`.
- **Layer:** one repeated building block. A Transformer stacks many identical layers.
- **Feed-forward network:** a small neural network applied to each position separately.
- **Logits and softmax:** raw scores for every token in the vocabulary, and the function that turns them into probabilities.

## Why it matters

Older recurrent models had to finish step 1 before starting step 2, so they were slow to train on big data, and information from far-away words had to survive many steps. In a Transformer layer, every pair of positions is connected in one step, and all positions are processed at the same time. The paper reports that this made models more parallelizable and much faster to train, with better translation quality.

If you build with LLMs, this design explains things you will meet constantly: why input has a maximum length, why long inputs cost more compute, and why generation happens one token at a time.

## When to use it

You rarely implement a Transformer yourself. You need to understand it when you:

- **choose a model family:** encoder-only, decoder-only or encoder-decoder;
- **reason about limits and cost:** attention work grows quickly with input length;
- **read model documentation or papers:** terms such as layers, heads, embeddings and masking come from here;
- **adapt a model:** fine-tuning, quantization and distillation all modify a Transformer.

If you only call a hosted model through an API, a rough mental picture is enough.

## How it works

For a decoder-only language model, one prediction runs like this:

1. **Embed.** Each token ID becomes a vector. Because the design has no recurrence or convolution, **positional information** is added to these vectors so the model can use word order. The original paper added fixed sine and cosine patterns; it found learned position vectors gave nearly identical results.
2. **Run a stack of layers.** Each layer has two sub-layers: **multi-head self-attention** and a **position-wise feed-forward network**. Each sub-layer is wrapped in a **residual connection** (the sub-layer's input is added back to its output) followed by **layer normalization** (rescaling the numbers to keep them stable).
3. **Mask the future.** When generating text, a position may only attend to itself and earlier positions. A **causal mask** blocks the rest, so predictions for position *i* depend only on positions before it.
4. **Score the vocabulary.** A final linear layer plus softmax turns the last vector into next-token probabilities.
5. **Choose one token** from those probabilities, append it, and repeat.

The attention step itself is covered in the next lesson.

## Types and variants

The original model had an **encoder** (reads the whole input) and a **decoder** (writes the output, also attending to the encoder). Today there are three families, summarised in the Hugging Face course:

| Family | Attention pattern | Typical use |
|---|---|---|
| Encoder-only (BERT-style) | Every position sees all positions, both directions | Understanding: classification, entity recognition |
| Decoder-only (GPT-style) | Each position sees only earlier positions | Text generation; most modern LLMs |
| Encoder-decoder | Encoder sees everything; decoder sees its own past plus the encoder | Translation, summarization |

Decoder-only models are usually trained in two phases: pretraining on next-token prediction, then instruction tuning. Researchers also try cheaper attention patterns for long inputs, such as local (window) attention, because standard attention does work proportional to the square of the sequence length.

## Worked example

The paper's base model uses `d_model = 512`, 8 attention **heads** (parallel attention computations), a per-head size of `512 / 8 = 64`, and a feed-forward inner size of 2048. Trace a 5-token input through one layer:

```text
embeddings                      5 x 512
per head: queries/keys/values   5 x 64   (8 heads)
per head: attention scores      5 x 5    (every token vs every token)
per head output                 5 x 64
8 heads joined side by side     5 x 512  (8 * 64 = 512)
feed-forward: expand, then back 5 x 2048 -> 5 x 512
```

The shape in and out of the layer is the same (`5 x 512`), which is what lets many layers be stacked. The 5 x 5 score table is why cost grows with the square of the length: at 10 tokens it is 100 entries per head.

With a causal mask on a 4-token input, token 1 may see 1 position, token 2 sees 2, token 3 sees 3 and token 4 sees 4:

```text
1 0 0 0
1 1 0 0
1 1 1 0
1 1 1 1
```

## Common mistakes

- **Thinking the model reads left to right like a recurrent network.** When a layer processes a whole sequence (for example during training), all positions are computed in parallel; the causal mask, not the order of computation, stops a position peeking ahead.
- **Forgetting position information.** The attention operation itself only compares vectors and has no built-in sense of order, which is why the paper adds positional encodings to the embeddings.
- **Mixing up the families.** "Transformer" does not mean "chatbot". Encoder-only models do not generate text.
- **Treating the paper's numbers as current.** The 6 layers, 512 width and 8 heads belong to the original base model; modern models differ. Check a model's own documentation.

## Key takeaways

- A Transformer is a stack of identical layers, each with attention and a feed-forward network, plus residual connections and layer normalization.
- Position information is added to the embeddings, because attention itself does not know order.
- Decoder-only models use a causal mask so each token only sees earlier tokens; this is what lets them generate text.
- Attention cost grows with the square of the sequence length, which drives input limits and cost.
