---
id: distillation
world: llms
title: Distillation
prerequisites: [transformer-architecture]
difficulty: advanced
lab: null
sources:
  - {title: "Hinton, Vinyals and Dean, Distilling the Knowledge in a Neural Network", url: "https://arxiv.org/abs/1503.02531"}
  - {title: "Sanh et al., DistilBERT", url: "https://arxiv.org/abs/1910.01108"}
  - {title: "Gemini API Additional Terms of Service (example of provider output restrictions)", url: "https://ai.google.dev/gemini-api/terms"}
last_verified: 2026-12-25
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
**Distillation** trains a small **student** model to imitate a larger **teacher** model (or a whole ensemble of models), so you can deploy the cheaper one. The idea comes from Hinton, Vinyals and Dean, who argued that training may use a huge, slow model while deployment needs low latency and low compute.

## Soft targets carry more information

A classifier is normally trained on a hard label: "this is a cat". But a trained teacher gives every wrong answer a probability too, and some wrong answers are far more likely than others. A cat photo might get a small chance of being a dog and a much smaller chance of being a truck. Those relative probabilities show how the teacher generalizes. The student is trained to match these **soft targets**, so it picks up that structure, not just the right answer.

## How it works

The softmax output layer has a **temperature** `T`, normally 1. A higher `T` makes the distribution softer, so the small probabilities become visible. The simplest recipe:

```text
1. Train the teacher.
2. Compute soft targets: teacher softmax at high T.
3. Train the student to match them at the same high T.
4. At deployment, run the student with T = 1.
```

If correct labels exist, the paper reports that adding a second objective on them helps: a weighted average of the soft-target loss and the ordinary label loss, with a considerably lower weight on the label term. It also notes that soft-target gradients shrink with temperature, so they are multiplied by T squared to keep the balance stable.

## Does it work for language models?

DistilBERT applied distillation during the pre-training of BERT-style models. Its authors report a model 40% smaller that keeps 97% of BERT's language understanding and runs 60% faster. For modern LLMs the recipes vary, so read the specific method's paper before assuming it works like the classic one above.

## Distillation vs quantization

Distillation trains a *new* model, usually smaller, to imitate another. Quantization keeps the *same* model and stores its numbers in fewer bits.

## Common mistakes

- **Expecting equal quality.** The student can lose capability; test it on your own tasks.
- **Ignoring terms.** If the teacher is a hosted model, its terms may restrict how outputs can be used. For example, one provider's API terms say you may not use the service to develop models that compete with it. Read the current terms of any provider whose outputs you would train on, and the licence of any open teacher.
