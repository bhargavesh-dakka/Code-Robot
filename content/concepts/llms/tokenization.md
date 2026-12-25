---
# SAMPLE: placeholder lesson used to exercise the engine; the real LLMs world is authored later.
id: tokenization
world: llms
title: Tokenization
prerequisites: []
difficulty: beginner
lab: sample-tokenizer-lab
sources:
  - {title: "Hugging Face Transformers: Tokenization algorithms", url: "https://huggingface.co/docs/transformers/tokenizer_summary"}
  - {title: "Claude docs: Token counting", url: "https://platform.claude.com/docs/en/build-with-claude/token-counting"}
last_verified: 2026-12-12
questions:
  - id: q-tokenization-1
    type: multiple_choice
    prompt: "How do subword tokenizers usually handle a rare word?"
    options:
      - "They map it to a single unknown token and drop it"
      - "They split it into smaller known pieces"
      - "They refuse to process the input"
      - "They translate it into a common word"
    correct: 1
  - id: q-tokenization-2
    type: fill_blank
    prompt: "A model reads and produces text in units called ___."
    accepted: [tokens, token]
---
# Tokenization

A language model does not read characters or whole words. A **tokenizer** first
splits text into **tokens**, and the model works on those.

Most modern tokenizers use *subword* algorithms such as byte pair encoding (BPE).
Common words usually stay as one token, while rare or unseen words are split into
smaller known pieces. This keeps the vocabulary compact and lets the model
represent words it has never seen.

Why it matters:

- Limits and prices are measured in tokens, not words.
- The same text can produce a different token count under a different tokenizer.
  Count tokens with the tokenizer of the model you plan to use.
