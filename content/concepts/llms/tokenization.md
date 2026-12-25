---
id: tokenization
world: llms
title: Tokenization
prerequisites: []
difficulty: beginner
lab: tokenizer-pipeline-lab
sources:
  - {title: "Hugging Face Transformers: Tokenization algorithms", url: "https://huggingface.co/docs/transformers/tokenizer_summary"}
  - {title: "Hugging Face LLM Course: Tokenizers", url: "https://huggingface.co/learn/llm-course/chapter2/4"}
  - {title: "Claude docs: Token counting", url: "https://platform.claude.com/docs/en/build-with-claude/token-counting"}
last_verified: 2026-12-25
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
A language model cannot read letters or words directly. It works on numbers. A **tokenizer** is the component that converts text into numbers before the model sees it, and back into text afterwards. The pieces it cuts text into are called **tokens**.

## Why it matters

Everything you meet when building with LLMs is measured in tokens: how much text fits in a request, how long an answer can be, and what a call costs. If you think in words or characters, your estimates will be off.

## How it works

Encoding happens in two steps. First the tokenizer **splits** the text into tokens. Then it looks each token up in its **vocabulary** (a fixed table of known tokens) and replaces it with an integer **ID**. Those IDs are what the model receives. **Decoding** runs the other way: IDs become tokens, and the tokens are joined into readable text.

Where to cut is the interesting part:

- **Whole words** give a huge vocabulary, and any word not in it becomes an "unknown" token, which loses information.
- **Single characters** give a tiny vocabulary and no unknowns, but sequences get much longer and each piece carries little meaning.
- **Subwords** sit in between. Frequent words stay whole; rare words are built from smaller pieces. For example, "annoyingly" might become `annoying` + `ly`.

A popular way to build a subword vocabulary is **byte pair encoding (BPE)**: start from single characters and repeatedly merge the most frequent adjacent pair into a new token. Byte-level BPE starts from the 256 possible byte values, so any text can be encoded without an unknown token.

```text
text   : "Let's do tokenization!"
tokens : ["Let", "'s", " do", " token", "ization", "!"]   (illustrative split)
ids    : [1234, 56, 78, 9012, 3456, 7]                    (illustrative numbers)
```

## A common mistake

Assuming token counts are portable. A tokenizer and its vocabulary belong to a model: the Hugging Face course stresses using the same rules and vocabulary the model was pretrained with. Vendors also change tokenizers between model generations; one vendor's docs warn that a newer tokenizer produced noticeably more tokens for the same text, and its token counter returns an *estimate*. Always count with the tokenizer or counting tool of the exact model you will call, and re-check when you switch models.
