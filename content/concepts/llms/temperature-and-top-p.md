---
id: temperature-and-top-p
world: llms
title: Temperature and Top-p
prerequisites: [tokenization, context-windows]
difficulty: intermediate
lab: null
sources:
  - {title: "Hugging Face blog: How to generate text with different decoding methods", url: "https://huggingface.co/blog/how-to-generate"}
  - {title: "Hugging Face Transformers: Generation strategies", url: "https://huggingface.co/docs/transformers/generation_strategies"}
  - {title: "Google Cloud docs: Content generation parameters (Gemini)", url: "https://docs.cloud.google.com/gemini/platform/models/capabilities/content-generation-parameters"}
last_verified: 2026-12-25
questions:
  - id: q-temperature-and-top-p-1
    type: multiple_choice
    prompt: "You lower the temperature from a high value to a low one. What happens to the next-token probabilities?"
    options:
      - "All tokens become equally likely"
      - "The vocabulary shrinks to the 50 most common tokens"
      - "The distribution sharpens, so likely tokens become even more likely"
      - "The model stops using probabilities and looks words up in a dictionary"
    correct: 2
  - id: q-temperature-and-top-p-2
    type: fill_blank
    prompt: "Always picking the single most probable next token is called ___ decoding."
    accepted: [greedy, "greedy search"]
  - id: q-temperature-and-top-p-3
    type: multiple_choice
    prompt: "Next-token probabilities are Paris 0.60, Lyon 0.25, Nice 0.10, Zebra 0.05. With top-p set to 0.8, which tokens can be sampled?"
    options:
      - "Paris and Lyon"
      - "Paris only"
      - "Paris, Lyon and Nice"
      - "All four tokens"
    correct: 0
  - id: q-temperature-and-top-p-4
    type: multiple_choice
    prompt: "Which setting is the better starting point for a task that needs predictable, non-creative output, such as extracting fields from text?"
    options:
      - "A high temperature, to encourage variety"
      - "A low temperature"
      - "Any value, since temperature never changes the output"
      - "A temperature of exactly 2, the standard for extraction"
    correct: 1
---
At every step an LLM produces a **probability distribution** over its whole vocabulary: a score between 0 and 1 for each possible next token, all adding up to 1. **Decoding** is the rule for turning that distribution into one chosen token. Temperature and top-p are two common knobs on that rule.

## Why it matters

The same prompt can give different answers depending on how tokens are chosen. Knowing the knobs helps you make output steadier for extraction and classification, or more varied for brainstorming.

## How it works

- **Greedy decoding** always takes the most likely token. It is simple, but on long outputs it tends to start repeating itself.
- **Sampling** picks a token at random, in proportion to its probability. Output becomes more varied, and also less repeatable.
- **Temperature** reshapes the distribution before sampling. Lower values sharpen it, so likely tokens dominate; higher values flatten it, so unlikely tokens get more chances. As temperature approaches 0, sampling behaves like greedy decoding. Google's docs say a temperature of 0 is *mostly* deterministic but small variation can remain.
- **Top-p** (also called nucleus sampling) cuts the candidate list: keep the smallest set of most-likely tokens whose probabilities add up past p, drop the rest, and sample from what remains. The set size adapts: few tokens when the model is confident, many when it is not.

```text
Paris 0.60 | Lyon 0.25 | Nice 0.10 | Zebra 0.05     (illustrative)
top-p = 0.8  ->  0.60 + 0.25 = 0.85 >= 0.8
candidates   ->  Paris, Lyon   (Nice and Zebra can no longer be picked)
```

Many APIs also offer **top-k**, which keeps a fixed number of tokens instead of a probability mass. Lower temperatures suit less open-ended tasks; higher ones suit creative work.

## A common mistake

Expecting these settings to behave the same everywhere. Parameter names, ranges and defaults differ across providers, and some newer models do not let you set them: Google's docs state that for some newer Gemini models, custom temperature, top-p and top-k values are ignored. Read your model's documentation before tuning. Also remember that sampling settings only change *how* a token is picked. They cannot add knowledge the model lacks, so a low temperature will not stop a confidently wrong answer.
