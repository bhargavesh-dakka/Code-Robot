---
id: tokenization
world: llms
title: Tokenization
prerequisites: []
difficulty: beginner
lab: tokenizer-pipeline-lab
sources:
  - {title: "Hugging Face Transformers: Tokenization algorithms", url: "https://huggingface.co/docs/transformers/tokenizer_summary"}
  - {title: "Hugging Face LLM Course: WordPiece tokenization", url: "https://huggingface.co/learn/llm-course/chapter6/6"}
  - {title: "Hugging Face LLM Course: Tokenizers", url: "https://huggingface.co/learn/llm-course/chapter2/4"}
  - {title: "OpenAI Cookbook: How to count tokens with tiktoken", url: "https://developers.openai.com/cookbook/examples/how_to_count_tokens_with_tiktoken"}
  - {title: "Claude docs: Token counting", url: "https://platform.claude.com/docs/en/build-with-claude/token-counting"}
last_verified: 2026-12-28
questions:
  - id: q-tokenization-1
    type: multiple_choice
    prompt: "A subword tokenizer meets a rare word it has never seen. What does it typically do?"
    options:
      - "Replaces the word with an unknown marker and moves on"
      - "Asks the model to guess a spelling"
      - "Breaks it into smaller pieces that are in its vocabulary"
      - "Looks up a synonym with a shorter spelling"
    correct: 2
  - id: q-tokenization-2
    type: fill_blank
    prompt: "After text is split into tokens, each token is looked up in the vocabulary and turned into an integer ___."
    accepted: [id, ids, "token id", "token ids", identifier, identifiers]
  - id: q-tokenization-3
    type: multiple_choice
    prompt: "Why should you count tokens with the tokenizer of the model you plan to call?"
    options:
      - "Every tokenizer splits text the same way, so only the model name matters"
      - "Different tokenizers can split the same text into different numbers of tokens"
      - "Token counts only matter for non-English text"
      - "The model name decides how many characters one token has"
    correct: 1
---
## What it is

A language model cannot read letters or words directly. It works on numbers. A **tokenizer** is the component that converts text into numbers before the model sees it, and converts the model's numbers back into text afterwards.

The pieces a tokenizer cuts text into are called **tokens**. A token can be a whole word, part of a word, a single character, or punctuation. The tokenizer owns a fixed table called the **vocabulary**, which gives every token an integer **ID**. Turning text into IDs is called **encoding**; turning IDs back into text is **decoding**.

## Why it matters

Almost everything you meet when building with LLMs is measured in tokens, not words or characters:

- **Limits.** How much text fits in one request, and how long an answer can be.
- **Cost.** API usage is typically priced per token.
- **Behaviour.** The model sees token IDs, not individual letters. That can be one reason tasks such as counting the letters in a word go wrong.

If you estimate in words or characters, your budgets and bills will be off.

## When to use it

You rarely call a tokenizer for fun. You reach for one when you need to:

- check that a prompt plus the expected answer fits in the **context window**;
- **estimate the cost** of a request before you send it;
- **split documents into chunks** of a known token size, for example for retrieval;
- **debug** odd behaviour, such as a model struggling with a rare word, an identifier or non-English text.

For a short chat message you can usually ignore it and let the API handle it. Once you work with long inputs, budgets or batch jobs, count tokens.

## How it works

Encoding runs in a few steps:

1. **Split.** The tokenizer cuts the text into pieces. A first rule often splits on spaces and punctuation, then a learned vocabulary splits further.
2. **Look up.** Each piece is replaced by its integer ID from the vocabulary.
3. **Model.** The model reads the IDs and produces new IDs, one at a time.
4. **Decode.** The output IDs are turned back into text.

The vocabulary is built **before** the model is trained, from a large body of text, and then stays fixed. The model learns to work with that exact vocabulary, so a model and its tokenizer belong together.

## Types and variants

Where to cut is the key design choice.

| Approach | Idea | Trade-off |
|---|---|---|
| Word-level | One token per word | Huge vocabulary. A word that is not in it becomes an "unknown" token, so new words cannot be handled. |
| Character-level | One token per character | Tiny vocabulary and no unknowns, but sequences become much longer and each token carries little meaning. |
| Subword | Frequent words stay whole, rare words split into pieces | Compact vocabulary and few unknowns. This is the common choice for LLMs. |

Popular subword algorithms include:

- **Byte pair encoding (BPE)** starts from single characters and repeatedly merges the most frequent neighbouring pair into a new token. **Byte-level BPE** starts from the 256 possible byte values, so every text can be encoded without an unknown token.
- **WordPiece** (used by BERT-style models) learns its vocabulary in a similar way but picks merges differently. At encode time it finds the longest piece in the vocabulary that matches the start of the word, and repeats.
- **Unigram** starts with many candidate pieces and removes the least useful ones until the vocabulary is the target size.
- **SentencePiece** is a library that applies BPE or Unigram to raw text, treating the space as part of the text. That helps with languages that do not put spaces between words.

## Worked example

Here is the toy example used in the Hugging Face docs. Suppose the training words are `hug` (10 times), `pug` (5), `pun` (12), `bun` (4) and `hugs` (5). BPE starts with single characters and counts neighbouring pairs:

```text
most frequent pair: "u" + "g"  ->  merge into "ug"
next frequent pair: "u" + "n"  ->  merge into "un"
vocabulary now has: b g h n p s u ug un
```

After these merges `hugs` is cut as `h` + `ug` + `s`. A real tokenizer keeps merging until it reaches its target vocabulary size.

Real tokenizers work the same way at scale. The OpenAI tiktoken cookbook encodes `"tiktoken is great!"` with its `o200k_base` encoding and gets 6 tokens, whose bytes decode to `t`, `ikt`, `oken`, ` is`, ` great` and `!`. Notice that the space is attached to the start of a word, which the cookbook calls typical. The cookbook also shows that different encodings split the same string differently: for `"2 + 2 = 4"` it reports 5 tokens with the older `r50k_base` encoding and 7 with `cl100k_base`.

## Common mistakes

- **Counting words or characters instead of tokens.** Rules of thumb vary with the language and the tokenizer, so measure instead of guessing.
- **Counting with the wrong tokenizer.** A tokenizer belongs to a model. Vendors also change tokenizers between model generations, and a token counter may return an estimate. Count with the tool for the exact model you will call, and re-check when you switch models.
- **Assuming token boundaries match word boundaries.** One word can be several tokens, and a token can start with a space.
- **Decoding single tokens carelessly.** A token does not always end on a character boundary, so decoding one token on its own can give broken text.

## Key takeaways

- A tokenizer turns text into integer IDs for the model, and back again.
- Limits, cost and speed are measured in tokens.
- Subword tokenizers keep common words whole and split rare words into known pieces.
- Always count tokens with the tokenizer that belongs to the model you use.
