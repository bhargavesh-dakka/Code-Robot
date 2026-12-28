---
id: distillation
world: llms
title: Distillation
prerequisites: [transformer-architecture]
difficulty: advanced
lab: distillation-lab
sources:
  - {title: "Hinton, Vinyals and Dean, Distilling the Knowledge in a Neural Network", url: "https://arxiv.org/abs/1503.02531"}
  - {title: "Sanh et al., DistilBERT", url: "https://arxiv.org/abs/1910.01108"}
  - {title: "Gemini API Additional Terms of Service (example of provider output restrictions)", url: "https://ai.google.dev/gemini-api/terms"}
last_verified: 2026-12-27
questions:
  - id: q-distillation-1
    type: multiple_choice
    prompt: "In classic distillation, what does the small student model learn from the teacher beyond the single correct label?"
    options:
      - "The teacher's weights, copied one by one"
      - "The teacher's training hardware settings"
      - "The teacher's full probability distribution over answers, including how likely the wrong ones are"
      - "Only the teacher's top-1 answer"
    correct: 2
  - id: q-distillation-2
    type: ordering
    prompt: "Order the steps of the simplest form of distillation described by Hinton and colleagues."
    items:
      - "Train a large teacher model (or an ensemble)"
      - "Produce soft targets from the teacher using a raised softmax temperature"
      - "Train the small student on those soft targets at the same raised temperature"
      - "Run the trained student at temperature 1"
  - id: q-distillation-3
    type: multiple_choice
    prompt: "How does distillation differ from quantization?"
    options:
      - "Quantization trains a new smaller model; distillation rounds the existing weights"
      - "Distillation trains a new, usually smaller model to imitate another; quantization stores an existing model's numbers in fewer bits"
      - "They are two names for the same technique"
      - "Distillation only works on image models"
    correct: 1
  - id: q-distillation-4
    type: fill_blank
    prompt: "Raising the softmax ___ produces a softer probability distribution over classes."
    accepted: ["temperature", "the temperature", "temp"]
---
## What it is

**Distillation** (also called knowledge distillation) trains a small **student** model to imitate a larger **teacher** model, or a whole ensemble of models, so you can deploy the cheaper one. The idea comes from Hinton, Vinyals and Dean, who argued that training can use a huge, slow model while deployment needs low latency and little compute.

Key terms:

- **Logits**: the raw scores a classifier produces for each possible answer before they are turned into probabilities.
- **Softmax**: the function that turns logits into probabilities that add up to 1.
- **Hard label**: the single correct answer ("this is a cat").
- **Soft targets**: the teacher's full probability distribution over all answers.

## Why it matters

A trained teacher gives every wrong answer a probability too, and some wrong answers are far more likely than others. In the paper's example, an image of a BMW has a small chance of being taken for a garbage truck, but that is still many times more likely than being taken for a carrot. Those relative probabilities show how the teacher generalizes. A student trained only on hard labels never sees them.

The authors also note that soft targets with high entropy (spread over several answers) carry more information per training case and give less variance between cases, so the student can often learn from less data and with a higher learning rate.

## When to use it

- You need a model that is cheaper or faster at serving time and can accept some loss in capability.
- You have a strong teacher you are allowed to learn from, and a representative set of inputs to run it on.
- Quantization alone does not make the model small or fast enough, since distillation can change the architecture and size.

If a cheaper existing model already meets your needs, use it. If the problem is memory and not size or speed, quantization may be simpler.

## How it works

The softmax of a classifier turns logit `zᵢ` for class `i` into probability

```text
qᵢ = exp(zᵢ / T) / Σⱼ exp(zⱼ / T)
```

where `T` is the **temperature**, normally 1. A higher `T` gives a softer distribution, which makes the small probabilities visible. The simplest recipe from the paper:

1. Train the teacher (or an ensemble).
2. Compute soft targets: the teacher's softmax at a high `T`, on a **transfer set** (the data used for this stage; it may be unlabeled or the original training set).
3. Train the student to match those targets, using the same high `T` in the student's softmax.
4. After training, run the student at `T = 1`.

If correct labels exist, the paper finds it helps to optimize a **weighted average of two objectives**: the cross-entropy against the soft targets (at the high `T`) and the cross-entropy against the true labels (at `T = 1`, using the same student logits), with a considerably lower weight on the label term. Gradients from the soft term shrink as `1/T²`, so the paper multiplies them by `T²` to keep the balance stable when `T` changes.

## Types and variants

| Variant | What the student matches | Note |
|---|---|---|
| Soft-target distillation | The teacher's softened probabilities | The classic recipe above |
| Logit matching | The teacher's logits directly | The paper shows this is a special case of distillation at high temperature |
| Distillation during pre-training | Teacher outputs plus other losses | DistilBERT: language-modelling, distillation and cosine-distance losses combined |
| Distilling from an ensemble | The average prediction of many models | The motivating case in the original paper |

## Worked example

A teacher scores three classes (cat, dog, truck) with logits `[4, 1, 0]`. Its softmax at different temperatures (recomputed by running the formula):

| T | cat | dog | truck |
|---|---|---|---|
| 1 | 0.936 | 0.047 | 0.017 |
| 3 | 0.613 | 0.226 | 0.162 |

At `T = 1` the wrong answers almost vanish. At `T = 3` the student can see that a dog is more plausible than a truck. Say a student has logits `[3, 1, 0]`. At `T = 3` its probabilities are 0.532, 0.273 and 0.196. The soft-target cross-entropy `−Σ pᵢ · ln qᵢ` (teacher `p`, student `q`) is 0.944, just above the teacher's own entropy of 0.930; a student that matched exactly would score 0.930. The hard-label loss for the correct answer "cat" at `T = 1` is `−ln 0.844 = 0.170`. Combined with weight 0.9 on the soft term (multiplied by `T² = 9`) and 0.1 on the hard term, the loss is `0.9 · 9 · 0.944 + 0.1 · 0.170 ≈ 7.66`. (The 0.9/0.1 split is illustrative; the paper only says the label term should get a considerably lower weight.)

## Common mistakes

- **Expecting equal quality.** The student can lose capability. DistilBERT's authors report a model 40% smaller that keeps 97% of BERT's language understanding and runs 60% faster, a deliberate trade-off measured on their benchmarks, not a general guarantee. Test the student on your own tasks.
- **Mixing up distillation and quantization.** Distillation trains a *new* model, usually smaller. Quantization keeps the *same* model and stores its numbers in fewer bits.
- **Using the classic recipe on any teacher.** It needs the teacher's probability distribution. If you can only get sampled text from a teacher, you do not have those soft targets, and modern LLM recipes differ. Read the specific method's paper.
- **Ignoring terms.** If the teacher is a hosted model, its terms may restrict how outputs can be used. For example, the Gemini API terms (effective March 2026 when checked) say you may not use the service to develop models that compete with it. Read the current terms of any provider whose outputs you would train on, and the licence of any open teacher.

## Key takeaways

- Distillation trains a small student to imitate a larger teacher's output distribution, not only its top answer.
- Raising the softmax temperature `T` softens the teacher's distribution so the relative likelihood of wrong answers becomes visible.
- With labels, combine the soft-target loss (scaled by `T²`) and the hard-label loss at `T = 1`, giving the label term the lower weight.
- Always evaluate the student on your own task and check the teacher's licence or terms first.
