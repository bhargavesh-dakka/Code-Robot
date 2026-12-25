---
id: quantization
world: llms
title: Quantization
prerequisites: [transformer-architecture]
difficulty: advanced
lab: null
sources:
  - {title: "Hugging Face Transformers: Quantization overview", url: "https://huggingface.co/docs/transformers/main/en/quantization/overview"}
  - {title: "Hugging Face Transformers: Quantization concepts", url: "https://huggingface.co/docs/transformers/main/en/quantization/concept_guide"}
  - {title: "Hugging Face Transformers: bitsandbytes", url: "https://huggingface.co/docs/transformers/main/en/quantization/bitsandbytes"}
last_verified: 2026-12-25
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
**Quantization** stores a model's numbers, usually its weights and sometimes its activations, using fewer bits. Smaller numbers mean a smaller model and less memory traffic, so a model that would not fit on your hardware may fit after quantizing.

## Why it matters

Models are commonly loaded in bf16, which takes 2 bytes per parameter. Hugging Face's docs give a rough guide for an 8-billion-parameter model's weights: about 16 GB in bf16, about 8 GB at 8 bits, and about 4 to 5 GB at 4 bits. Fewer bits cost some accuracy, and each method balances memory, speed and accuracy differently.

## How it works

Quantization maps a range of precise values onto a small set of integers: int8 has 256 values, int4 only 16. In the common *affine* scheme, a **scale** is the size of one integer step and a **zero point** is the integer that stands for 0.0. Example adapted from the Hugging Face docs:

```text
tensor range: -1.8 ... 2.4  ->  int8 range: -128 ... 127
scale  ≈ 0.0165      zero point = -19
0.5  -> 11  (stored)  ->  dequantized ≈ 0.494   # rounding error ≈ 0.006
```

Dequantizing gives back only an approximation, and the gap is the rounding error. Methods differ in how they keep it small:

- **Granularity.** One large outlier stretches a whole tensor's range. Giving each channel or small group its own scale narrows the range each must cover, at the cost of storing more scales. Most low-bit methods work per group.
- **What is quantized.** *Weight-only* methods keep activations in higher precision and dequantize weights just before each multiplication. *Weight-and-activation* methods also quantize activations and need hardware that supports the low-precision math.
- **When.** *Post-training quantization (PTQ)* converts a trained model. Some PTQ methods use a small calibration dataset to choose better scales; others need none. *Quantization-aware training* simulates rounding during training so the model learns to tolerate it.

## Speed is not guaranteed

Weight-only quantization usually saves memory, but dequantizing adds work. It tends to speed up generation when the model is memory-bound, meaning each token step is dominated by reading weights from memory. Measure on your own hardware.

## Using it

In Hugging Face Transformers you pass a quantization config when loading, for example bitsandbytes 4-bit with `load_in_4bit=True`; some methods instead load a checkpoint that was already quantized. Not every method can save its quantized weights.

## Common mistake

Treating the bit count as the whole story. Each method makes its own trade-off between memory, speed and accuracy, so two 4-bit models can behave differently. Compare quantized and original models on your own evaluation set before you ship.
