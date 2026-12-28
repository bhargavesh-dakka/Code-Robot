---
id: temperature-and-top-p
world: llms
title: Temperature and Top-p
prerequisites: [tokenization, context-windows]
difficulty: intermediate
lab: temperature-and-top-p-lab
sources:
  - {title: "Hugging Face blog: How to generate text with different decoding methods", url: "https://huggingface.co/blog/how-to-generate"}
  - {title: "Hugging Face Transformers: Generation strategies", url: "https://huggingface.co/docs/transformers/generation_strategies"}
  - {title: "Google Cloud docs: Content generation parameters (Gemini)", url: "https://docs.cloud.google.com/gemini/platform/models/capabilities/content-generation-parameters"}
  - {title: "Hinton, Vinyals, Dean: Distilling the Knowledge in a Neural Network (section 2, softmax temperature)", url: "https://ar5iv.labs.arxiv.org/html/1503.02531"}
last_verified: 2026-12-27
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
## What it is

At every step a language model produces a **probability distribution** over its whole vocabulary: one number between 0 and 1 for each possible next token, all adding up to 1. **Decoding** is the rule that turns that distribution into one chosen token. The chosen token is added to the text and the process repeats.

Three terms:

- **Logits** are the model's raw scores, before they become probabilities.
- **Temperature** is a number that reshapes the distribution before a token is picked.
- **Top-p** (also called **nucleus sampling**) is a filter that removes the unlikely tail of the distribution.

## Why it matters

The same prompt can produce different answers depending on how the token is picked. Always taking the single most likely token is steady but, on long outputs, tends to start repeating itself; the Hugging Face documentation says greedy search breaks down on longer sequences for this reason. Picking at random according to the probabilities gives more varied text, but a plain random pick can also yield incoherent text.

Temperature and top-p are the knobs that move you between "predictable" and "varied".

## When to use it

- **Extraction, classification, structured answers:** you want the same answer each time, so use a lower temperature (or a small top-p).
- **Brainstorming, creative writing, many alternative phrasings:** you want variety, so use a higher temperature.
- **Debugging flaky output:** if answers change from run to run, check these settings first.

You can often skip tuning, because prompt wording usually matters more. Also check that your model allows it: Google's documentation says that for some newer Gemini models, custom values for temperature, top-p and top-k are ignored.

## How it works

**Greedy decoding** always picks the highest-probability token. **Sampling** picks randomly, in proportion to the probabilities, so a token with probability 0.1 is chosen about one time in ten.

**Temperature** `T` divides the logits before the softmax. The softmax with temperature is the formula from Hinton et al.:

```text
q_i = exp(z_i / T) / sum_j exp(z_j / T)
```

Here `z_i` is the logit for token `i`. At `T = 1` you get the ordinary distribution. A higher `T` gives a softer, flatter distribution; a lower `T` gives a sharper one. As `T` approaches 0, sampling approaches greedy decoding, and Google's documentation says a temperature of 0 always selects the highest-probability token.

**Top-p** sorts the tokens from most to least likely and keeps the smallest group whose probabilities add up to at least `p`. Everything else is dropped and the remaining probabilities are rescaled to add up to 1 again. The group size adapts: few tokens when the model is confident, many when it is not.

**Order matters, and varies.** Libraries differ in how they combine the settings. Google's page describes filtering with top-K and top-P first and then sampling with temperature. The lab for this lesson applies temperature first, only to keep the exercise simple.

## Types and variants

| Method | What it does | Note |
|---|---|---|
| Greedy | Always the top token | Steady, but repeats itself in long text |
| Beam search | Keeps several candidate sequences and picks the best overall | Suits tasks with a predictable output length; not guaranteed to find the most likely sequence |
| Sampling with temperature | Random pick from the reshaped distribution | Lower `T` is steadier, higher `T` is more varied |
| Top-k | Keep a fixed number `k` of most likely tokens | Does not adapt to how confident the model is |
| Top-p (nucleus) | Keep the smallest set reaching probability `p` | Adapts; can be combined with top-k |

## Worked example

Four tokens with made-up logits `[2, 1, 0, -1]`. Applying the formula at three temperatures (probabilities rounded to three places):

| Temperature | Probabilities | Tokens kept by top-p = 0.8 |
|---|---|---|
| 0.5 (sharper) | 0.865, 0.117, 0.016, 0.002 | 1 |
| 1 (normal) | 0.644, 0.237, 0.087, 0.032 | 2 |
| 2 (flatter) | 0.455, 0.276, 0.167, 0.102 | 3 |

At `T = 1`, the top two tokens add up to `0.644 + 0.237 = 0.881`, which reaches 0.8, so two tokens remain. They are rescaled: `0.644 / 0.881 = 0.731` and `0.237 / 0.881 = 0.269`.

A second example with a fixed distribution: Paris 0.60, Lyon 0.25, Nice 0.10, Zebra 0.05 and top-p 0.8. Paris plus Lyon reaches `0.85`, so only those two can be sampled. After rescaling they become `0.60 / 0.85 = 0.706` and `0.25 / 0.85 = 0.294`.

Note what top-p did: "Nice" and "Zebra" now have zero chance. Cutting off the unlikely tail is the point of the filter.

## Common mistakes

- **Expecting the same behaviour everywhere.** Names, ranges and defaults differ across providers, and some models ignore the settings.
- **Believing temperature 0 guarantees identical output.** Google's documentation says responses are mostly deterministic but a small amount of variation is still possible. A fixed seed is described as best effort.
- **Using low temperature to fix wrong answers.** These settings change how a token is picked, not what the model knows. A low temperature will not stop a confidently wrong answer.
- **Cranking everything at once.** Changing temperature and top-p together makes results hard to interpret. Change one and compare.
- **Mixing up top-k and top-p.** Top-k keeps a fixed count of tokens; top-p keeps a fixed share of the probability.

## Key takeaways

- Decoding turns a probability distribution into one token; greedy picks the top one, sampling picks randomly.
- Temperature divides the logits before the softmax: lower is sharper and steadier, higher is flatter and more varied.
- Top-p keeps the smallest set of top tokens reaching probability `p` and rescales them, so its size adapts to the model's confidence.
- Settings are provider-specific, some models ignore them, and they never add knowledge.
