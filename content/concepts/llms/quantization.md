---
id: quantization
world: llms
title: Quantization
prerequisites: [transformer-architecture]
difficulty: advanced
lab: quantization-lab
sources:
  - {title: "Hugging Face Transformers: Quantization overview", url: "https://huggingface.co/docs/transformers/main/en/quantization/overview"}
  - {title: "Hugging Face Transformers: Quantization concepts", url: "https://huggingface.co/docs/transformers/main/en/quantization/concept_guide"}
  - {title: "Hugging Face Transformers: bitsandbytes", url: "https://huggingface.co/docs/transformers/main/en/quantization/bitsandbytes"}
  - {title: "Dettmers et al., QLoRA (block-wise quantization background)", url: "https://arxiv.org/abs/2305.14314"}
last_verified: 2026-12-27
questions:
  - id: q-quantization-1
    type: multiple_choice
    prompt: "What is the main trade-off of quantizing a model's weights?"
    options:
      - "Less memory is needed, at the cost of some accuracy from rounding"
      - "More memory is needed, but answers become more accurate"
      - "The model is retrained from scratch on new data"
      - "Prompts must be shorter, but accuracy is unchanged"
    correct: 0
  - id: q-quantization-2
    type: multiple_choice
    prompt: "Why do many low-bit methods use one scale per small group of weights instead of one per whole tensor?"
    options:
      - "Groups let the model skip the rounding step"
      - "Per-tensor scales cannot be stored on disk"
      - "A single large outlier would stretch the range and waste precision for all other weights"
      - "Groups make the model larger so it is more accurate"
    correct: 2
  - id: q-quantization-3
    type: match_pairs
    prompt: "Match each granularity to how many values share one scale."
    pairs:
      - ["Per-tensor", "The whole tensor shares one scale"]
      - ["Per-channel", "Each output row gets its own scale"]
      - ["Per-group", "Each block of consecutive weights, such as 128, gets a scale"]
  - id: q-quantization-4
    type: fill_blank
    prompt: "Quantizing an already trained model, without retraining it, is called ___ quantization (abbreviated PTQ)."
    accepted: ["post-training", "post training", "posttraining"]
---
## What it is

**Quantization** stores a model's numbers in fewer bits. The numbers are usually the **weights** (the learned values) and sometimes the **activations** (the intermediate values computed while the model runs). A weight kept as a 16-bit number might become an 8-bit or 4-bit integer plus a shared **scale**, a number that converts the small integers back to real-sized values.

A quantized number can take only a small set of values: 256 for an 8-bit integer (int8) and 16 for int4. So every quantization method introduces **rounding error**, and methods differ in how they keep that error from hurting the model's output.

## Why it matters

Memory is often the limit. Models are commonly loaded in bf16, a 16-bit format that takes 2 bytes per parameter. Hugging Face's overview gives a rough guide for an 8-billion-parameter model's weights: about 16 GB in bf16, about 8 GB at 8 bits and about 4 to 5 GB at 4 bits. The same page cautions that fewer bits cost some accuracy, and that each method balances memory, speed and accuracy differently.

Without quantization, a model that does not fit on your hardware simply cannot be loaded. Reading fewer bytes from memory can also speed up generation in some setups (see below).

## When to use it

- The model does not fit in your GPU or device memory at 16 bits.
- You run an open-weights model yourself and want to cut memory or serving cost.
- You want to fine-tune a large model on limited hardware (the next lesson, QLoRA, builds on this).

Skip it, or check carefully, when you call a hosted API (the provider decides how its model is stored) or when your task is very sensitive to small quality drops.

## How it works

Quantization maps a range of precise values onto a small set of integers. The common **affine** scheme uses two numbers:

- the **scale** `S`, the size of one integer step in the original units;
- the **zero point** `Z`, the integer that stands for 0.0.

```text
quantize:    q = round(x / S + Z)
dequantize:  x ≈ S · (q − Z)
```

Dequantizing gives back only an approximation; the gap is the rounding error. **Symmetric** quantization fixes `Z = 0` and assumes the range is `[-a, a]`, so only a scale is stored. The QLoRA paper describes this style for int8: divide by the largest absolute value `absmax`, multiply by 127 and round, which uses the range -127 to 127. The price is that some representable values go unused when the weights lean to one side of zero.

Rounding to the nearest integer means the error for a value inside the range is at most half a step, `S / 2`. A large **outlier** (one value far bigger than the rest) stretches `absmax`, so `S` grows and every other value gets coarser.

## Types and variants

Three choices distinguish most methods.

**Granularity**: how many values share one scale.

| Granularity | Values sharing a scale | Trade-off |
|---|---|---|
| Per-tensor | the whole tensor | cheapest to store, hurt most by outliers |
| Per-channel | each output row of a weight matrix | narrower range per row |
| Per-group (block) | a block of consecutive weights, such as 128 | best accuracy, one extra scale per block |

**What is quantized.** *Weight-only* methods keep activations in 16-bit and dequantize weights just before each matrix multiplication. *Weight-and-activation* methods quantize both and need hardware with low-precision math. Weight-only methods save memory but are not always faster, because dequantizing adds work. They tend to help when generation is memory-bound, meaning each step mostly waits on reading weights.

**When it happens.** *Post-training quantization (PTQ)* converts a model that is already trained. Some PTQ methods need no data; others run a small calibration dataset through the model to pick better scales. *Quantization-aware training (QAT)* simulates rounding while training so the model learns to tolerate it, and usually gives the best accuracy at very low bit widths but requires training.

Data types vary too: int8, int4 (two values packed into one byte), 8-bit and 4-bit floating-point formats, and bitsandbytes' NF4, which spaces its 16 values unevenly with more of them near zero where most weights are.

## Worked example

Quantize five numbers to int8 with a symmetric scale (checked by running the arithmetic):

```text
x        = [1.27, -1.27, 0.5, 0.333, 0]
absmax   = 1.27            scale S = 1.27 / 127 = 0.01
q        = [127, -127, 50, 33, 0]
restored = [1.27, -1.27, 0.5, 0.33, 0]
max error = 0.003          (the bound is S / 2 = 0.005)
```

Now add an outlier. Take `[0.14, 0.26, -0.33, 0.41, 12.7, 0.17, -0.22, 0.31]`. With one scale for all eight values, `absmax = 12.7` so `S = 0.1`, and the first four values come back as 0.1, 0.3, -0.3 and 0.4, with errors up to 0.04. If the values are split into blocks of four, the first block has its own scale of about 0.0032 and its error drops to at most about 0.0015. The second block still contains the outlier, so it stays coarse. That is why block-wise scales help most for the many ordinary weights, at the cost of storing one scale per block.

## Common mistakes

- **Treating the bit count as the whole story.** Two 4-bit models from different methods can behave differently. Compare the quantized and original model on your own evaluation set before shipping.
- **Assuming a smaller file means less memory or more speed.** Hugging Face notes that most GGUF models are dequantized to full precision as they load in Transformers, so they then use as much memory as an unquantized model. Check your actual memory and latency.
- **Forgetting the scales cost memory.** Per-group scales are extra numbers stored next to the weights.
- **Expecting to train the quantized weights.** In bitsandbytes, 8-bit and 4-bit training is supported only for extra parameters such as adapters.
- **Ignoring outliers.** One extreme value can ruin a per-tensor scale. LLM.int8() in bitsandbytes handles this by computing outlier hidden-state values in fp16 instead of 8-bit.

## Key takeaways

- Quantization stores weights (and sometimes activations) in fewer bits using integers plus a scale, trading some accuracy for memory.
- Rounding error is at most half a step, and a large outlier makes the step bigger for everything else.
- Finer scale granularity (per-channel, per-group) improves accuracy at the cost of extra stored scales.
- Weight-only quantization saves memory but is not guaranteed to be faster; measure on your own hardware and task.
