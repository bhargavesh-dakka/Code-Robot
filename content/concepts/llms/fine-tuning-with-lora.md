---
id: fine-tuning-with-lora
world: llms
title: Fine-tuning with LoRA
prerequisites: [transformer-architecture]
difficulty: advanced
lab: fine-tuning-with-lora-lab
sources:
  - {title: "Hu et al., LoRA: Low-Rank Adaptation of Large Language Models", url: "https://arxiv.org/abs/2106.09685"}
  - {title: "Hugging Face PEFT: LoRA conceptual guide", url: "https://huggingface.co/docs/peft/main/en/conceptual_guides/lora"}
  - {title: "Dettmers et al., QLoRA (memory discussion)", url: "https://arxiv.org/abs/2305.14314"}
last_verified: 2026-12-28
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
## What it is

**Fine-tuning** means continuing to train a pre-trained model on your own examples so that it behaves the way you want. In **full fine-tuning** every weight (every learned number) in the model is updated. That is simple, but each tuned copy is as big as the original model.

**LoRA** (Low-Rank Adaptation) is a **parameter-efficient** alternative. It **freezes** the pre-trained weights, meaning they are never changed, and trains a small add-on for each weight matrix you choose to adapt. The add-on is made of two thin matrices, so the number of trainable values is small.

Key terms:

- **Weight matrix `W₀`**: a grid of learned numbers with `d` rows and `k` columns, for example a projection inside an attention layer.
- **Rank `r`**: the width of the thin matrices. Low rank means the update is built from only a few directions.
- **Adapter**: the trained pair of small matrices, stored separately from the base model.

## Why it matters

Training needs memory for more than the weights. For every trainable weight it also stores a gradient (how to nudge that weight) and, with the common Adam optimizer, extra optimizer state. Full fine-tuning pays that cost for the whole model. The LoRA paper points out that deploying one fully fine-tuned copy per task of a 175-billion-parameter model is prohibitively expensive.

LoRA avoids most of that. The authors report, for a 175B model compared with Adam full fine-tuning, about 10,000 times fewer trainable parameters and about 3 times less GPU memory, with quality on par or better on the models they tested. Hugging Face's PEFT docs summarize the benefits as far fewer trainable parameters, a frozen base that many lightweight adapters can share, and no added inference latency.

## When to use it

Reach for LoRA when:

- you want to specialise a model on your own data (style, format, domain) but cannot afford full fine-tuning;
- one base model must serve several tasks or customers, each with its own small adapter;
- you want experiments to be cheap to train, store and swap.

You can often skip fine-tuning entirely. If the model only lacks facts, retrieval or a better prompt is usually simpler. And the data decides the outcome: the QLoRA authors found data quality mattered far more than dataset size.

## How it works

For a frozen matrix `W₀` of shape `d × k`, LoRA learns two matrices, `B` (`d × r`) and `A` (`r × k`), with `r` much smaller than both `d` and `k`. The adapted layer computes:

```text
h = W₀·x + (α / r) · B·A·x
```

- `B·A` has the same shape as `W₀`, so it can be added to it.
- `A` starts with random values and `B` with zeros, so at the start `B·A` is zero and the model behaves exactly like the base model.
- `α` (`lora_alpha`) is a constant; dividing by `r` reduces how much you must retune other hyperparameters when you change the rank.
- Only `A` and `B` receive gradient updates.

Trainable values per adapted matrix: **`r · (d + k)`**, compared with `d · k` for full fine-tuning.

After training you can compute `W = W₀ + (α/r)·B·A` once and use `W` like an ordinary matrix. This is **merging**. The merged model is exactly as fast as the original, which is how LoRA avoids adding inference latency. PEFT offers `merge_and_unload()` for it.

## Types and variants

| Approach | What is trained | Trade-off |
|---|---|---|
| Full fine-tuning | Every weight | Most flexible, highest memory, one full copy per task |
| LoRA | Low-rank `A` and `B` per chosen matrix | Small adapters, mergeable, base must still be loaded |
| Adapter layers (the older design the LoRA paper compares with) | Extra small layers inserted in the network | Cannot be merged away, so they add inference latency |
| QLoRA | LoRA on top of a 4-bit base model | Cuts base-model memory too (next lessons) |

Common PEFT settings: `r` sets the rank, `target_modules` chooses which layers get adapters (attention blocks are the typical choice), `lora_alpha` sets the scaling, and `use_rslora=True` switches the scaling to `lora_alpha/√r`, which PEFT's docs say works better at higher ranks.

## Worked example

Take one square weight matrix with `d = k = 4096` (an illustrative size).

| Method | Trainable values | Share of full |
|---|---|---|
| Full | 4096 · 4096 = 16,777,216 | 100% |
| LoRA r = 1 | 1 · 8192 = 8,192 | 0.05% |
| LoRA r = 8 | 8 · 8192 = 65,536 | 0.39% |
| LoRA r = 16 | 16 · 8192 = 131,072 | 0.78% |

At `r = 8` that is 256 times fewer values for this matrix. A tiny merge by hand: let `W₀` be the 2×2 identity, `B = [[1],[2]]`, `A = [[3, 4]]`, `r = 1`, `α = 2` so the scale is 2. Then `B·A = [[3,4],[6,8]]` and the merged matrix is `[[1+6, 8],[12, 1+16]] = [[7, 8],[12, 17]]`.

## Common mistakes

- **Thinking LoRA shrinks the model you load.** The frozen base still has to sit in memory. The QLoRA paper notes that most fine-tuning memory goes to activation gradients, not to the LoRA parameters, so shrinking the adapter further saves little.
- **Assuming a higher rank is always better.** On two benchmarks with the 175B GPT-3 model, the LoRA paper found that a rank as small as one was enough when adapting two attention matrices, though the authors do not expect a small rank to work for every task. Rank is a setting to tune, not to maximise.
- **Forgetting the adapter belongs to one base model.** `A` and `B` only make sense on the exact `W₀` they were trained against.
- **Blaming the method for bad data.** LoRA changes how you train, not what you train on.

## Key takeaways

- LoRA freezes the base weights and trains two thin matrices `B` and `A` per adapted layer.
- Trainable values per matrix are `r·(d+k)` instead of `d·k`, a huge saving when `r` is small.
- The adapter can be merged into the base weights, so inference costs no extra latency.
- You save training memory and storage per task, not the memory needed to load the base model.
