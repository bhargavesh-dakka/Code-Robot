---
id: transformer-architecture
world: llms
title: Transformer Architecture
prerequisites: [tokenization]
difficulty: intermediate
lab: null
sources:
  - {title: "Vaswani et al.: Attention Is All You Need (arXiv 1706.03762)", url: "https://arxiv.org/abs/1706.03762"}
  - {title: "Hugging Face LLM Course: How do Transformers work?", url: "https://huggingface.co/learn/llm-course/chapter1/4"}
  - {title: "Hugging Face LLM Course: Transformer Architectures", url: "https://huggingface.co/learn/llm-course/chapter1/6"}
last_verified: 2026-12-25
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
The **Transformer** is the neural-network design behind almost every modern LLM. It was introduced in 2017 in the paper "Attention Is All You Need" for machine translation, and it replaced older designs that read a sequence step by step (recurrent networks) or through small sliding windows (convolutional networks) with one idea: **attention**, which lets every position look at other positions directly.

## Why it matters

Knowing the pieces helps you reason about cost, limits and behaviour. Attention is why long prompts get expensive, and the decoder's one-token-at-a-time nature is why output is generated sequentially. It also explains why one design shows up in chat models, text classifiers and translators.

## How it works

Text is first tokenized. Each token ID becomes an **embedding**: a learned vector of numbers. Because attention by itself has no sense of order, the model adds **positional encodings** (information about where each token sits) to those vectors.

The vectors then pass through a **stack of identical layers**. Each layer has two sub-layers:

1. **Attention**, where each position gathers information from others (next lesson).
2. A **feed-forward network**, a small neural network applied to each position separately.

Both are wrapped with residual connections (the sub-layer's input is added back to its output) and layer normalization. At the top, a linear layer and a **softmax** turn the final vectors into probabilities for the next token.

The original design had an **encoder** (reads the whole input) and a **decoder** (writes the output, and is masked so a position cannot see later ones). Today there are three families:

- **Encoder-only**: sees the whole input in both directions; used for understanding tasks.
- **Decoder-only**: sees only earlier tokens; trained to predict the next token. Most modern LLMs use this.
- **Encoder-decoder**: reads an input, then generates; common for translation and summarization.

Chat-style LLMs are usually pretrained on next-token prediction and then tuned to follow instructions.

## A common mistake

Thinking "Transformer" means "chatbot". It is an architecture, a blueprint. A **checkpoint** is a trained set of weights for that blueprint, and the same blueprint can be trained for very different jobs.
