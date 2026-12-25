---
id: fine-tuning-with-lora
world: llms
title: Fine-tuning with LoRA
prerequisites: [transformer-architecture]
difficulty: advanced
lab: null
sources:
  - {title: "Hu et al., LoRA: Low-Rank Adaptation of Large Language Models", url: "https://arxiv.org/abs/2106.09685"}
  - {title: "Hugging Face PEFT: LoRA conceptual guide", url: "https://huggingface.co/docs/peft/main/en/conceptual_guides/lora"}
  - {title: "Dettmers et al., QLoRA (memory discussion)", url: "https://arxiv.org/abs/2305.14314"}
last_verified: 2026-12-25
questions:
  - id: q-fine-tuning-with-lora-1
    type: multiple_choice
    prompt: "During LoRA fine-tuning, which weights are updated by training?"
    options:
      - "All of the base model's weights"
      - "Only the small injected low-rank matrices; the base weights stay frozen"
      - "Only the tokenizer's vocabulary"
      - "Only the final output layer of the base model"
    correct: 1
  - id: q-fine-tuning-with-lora-2
    type: multiple_choice
    prompt: "Why can a LoRA-adapted model add no extra inference latency?"
    options:
      - "The adapter weights can be merged into the base weights after training"
      - "LoRA skips the attention layers at inference time"
      - "The adapter runs on a separate GPU in parallel"
      - "LoRA deletes the base model after training"
    correct: 0
  - id: q-fine-tuning-with-lora-3
    type: fill_blank
    prompt: "In LoRA, the size of the inner dimension shared by the two small matrices is called the ___, usually written r."
    accepted: ["rank", "the rank", "lora rank"]
  - id: q-fine-tuning-with-lora-4
    type: ordering
    prompt: "Order the steps of fine-tuning a model with LoRA using Hugging Face PEFT."
    items:
      - "Instantiate the base model"
      - "Create a LoraConfig with settings such as r and target_modules"
      - "Wrap the base model with get_peft_model to get a trainable PeftModel"
      - "Train the PeftModel as you would train the base model"
---
**Fine-tuning** continues training a pre-trained model on your own examples so it behaves the way you want. Full fine-tuning updates *every* weight, so each tuned copy is as large as the original, and training needs memory for gradients and optimizer state across all of them. For very large models that is costly to train, store and serve.

**LoRA** (Low-Rank Adaptation) avoids that. It freezes the pre-trained weights and trains a small add-on for each targeted layer.

## How it works

A layer's weight matrix `W` maps inputs of size h to outputs of size o. LoRA keeps `W` frozen and learns two thin matrices whose product has the same shape as `W`'s update:

```text
output = X·W  +  scale · X·A·B        # A is h×r, B is r×o, r is small
```

`r` is the **rank**. Because the update is the product of two thin matrices, you train far fewer numbers. Illustrative arithmetic: a 4096×4096 matrix holds about 16.8 million weights, while A and B at r = 8 hold about 65 thousand. The LoRA paper reports, for GPT-3 175B compared with Adam fine-tuning, up to 10,000 times fewer trainable parameters and about 3 times less GPU memory, with quality on par or better on the models it tested. It also found that, for GPT-3, a rank of just one or two could suffice.

Three practical consequences:

- **Swappable adapters.** One frozen base model can serve many tasks; switching tasks means swapping the small A and B matrices.
- **No added latency.** After training, A·B can be merged into `W`, so the merged model runs like a normal one. PEFT offers `merge_and_unload()` for this.
- **Few knobs.** In PEFT, `r` sets the rank, `target_modules` picks which layers get adapters (attention blocks are the typical choice), and `lora_alpha` sets the scaling.

## Workflow in PEFT

Instantiate the base model, create a `LoraConfig`, wrap the model with `get_peft_model()`, then train it as usual.

## Trade-offs

- The frozen base model still has to be loaded, so you save training memory, not the model's own footprint. The QLoRA paper notes that most fine-tuning memory goes to activation gradients rather than to the LoRA parameters, so shrinking the adapters further saves little.
- Training data still decides the outcome. The QLoRA authors found that data quality mattered far more than dataset size.
- LoRA is one parameter-efficient method among several, and it can be combined with others.

Next: **QLoRA** also compresses the frozen base model.
