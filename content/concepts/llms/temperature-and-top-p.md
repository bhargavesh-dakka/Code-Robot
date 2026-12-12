---
# SAMPLE: placeholder lesson used to exercise the engine; the real LLMs world is authored later.
id: temperature-and-top-p
world: llms
title: Temperature and Top-p
prerequisites: [tokenization, context-windows]
difficulty: intermediate
lab: null
sources:
  - {title: "Hugging Face Transformers: GenerationConfig (temperature, top_p)", url: "https://huggingface.co/docs/transformers/main_classes/text_generation"}
  - {title: "Holtzman et al.: The Curious Case of Neural Text Degeneration (nucleus sampling)", url: "https://arxiv.org/abs/1904.09751"}
last_verified: 2026-12-12
questions:
  - id: q-temperature-top-p-1
    type: multiple_choice
    prompt: "What does top-p (nucleus) sampling do?"
    options:
      - "Samples only from the smallest set of most probable tokens whose probabilities add up to p"
      - "Always picks the single most likely token"
      - "Multiplies every token probability by p"
      - "Limits the reply to p tokens"
    correct: 0
  - id: q-temperature-top-p-2
    type: match_pairs
    prompt: "Match each setting to its typical effect."
    pairs:
      - ["Low temperature", "More predictable output"]
      - ["High temperature", "More varied output"]
      - ["Low top-p", "Fewer candidate tokens"]
---
# Temperature and Top-p

When a model picks the next token it first gets a probability for every token in
its vocabulary. Two common settings shape how it samples from them.

**Temperature** rescales those probabilities before sampling. Lower values make
the likeliest tokens even more dominant and the output more predictable. Higher
values flatten the distribution and make output more varied.

**Top-p** (nucleus sampling) keeps only the smallest set of most probable tokens
whose probabilities add up to `top_p` or higher, and samples from that set. A
value of 1.0 keeps everything. Lower values cut off the unlikely tail.

Practical notes:

- Defaults vary by library and provider; check the docs of the one you use.
- Tune one setting at a time so you can see its effect.
