---
id: qlora
world: llms
title: QLoRA
prerequisites: [fine-tuning-with-lora, quantization]
difficulty: advanced
lab: qlora-lab
sources:
  - {title: "Dettmers et al., QLoRA: Efficient Finetuning of Quantized LLMs", url: "https://arxiv.org/abs/2305.14314"}
  - {title: "Hugging Face Transformers: bitsandbytes", url: "https://huggingface.co/docs/transformers/main/en/quantization/bitsandbytes"}
  - {title: "Hugging Face PEFT: LoRA conceptual guide (LoftQ initialization)", url: "https://huggingface.co/docs/peft/main/en/conceptual_guides/lora"}
last_verified: 2026-12-28
questions:
  - id: q-qlora-1
    type: multiple_choice
    prompt: "What does QLoRA add on top of LoRA?"
    options:
      - "It trains all base weights in 4-bit instead of using adapters"
      - "It keeps the frozen base model in 4-bit and trains LoRA adapters through it"
      - "It replaces the base model with a smaller distilled model"
      - "It removes the need for a GPU entirely"
    correct: 1
  - id: q-qlora-2
    type: ordering
    prompt: "Order what happens when QLoRA uses one quantized weight tensor during training."
    items:
      - "The weights sit in memory in 4-bit storage form"
      - "The tensor is dequantized to a 16-bit computation type such as BFloat16"
      - "The matrix multiplication runs in 16-bit"
      - "Gradients flow back through the frozen base weights and update only the LoRA adapters"
  - id: q-qlora-3
    type: match_pairs
    prompt: "Match each QLoRA ingredient to its job."
    pairs:
      - ["4-bit NormalFloat (NF4)", "A 4-bit data type suited to normally distributed weights"]
      - ["Double quantization", "Quantizes the quantization constants to save memory"]
      - ["Paged optimizers", "Use unified memory to absorb memory spikes"]
      - ["LoRA adapters", "The small trainable weights that are actually updated"]
  - id: q-qlora-4
    type: fill_blank
    prompt: "The 4-bit data type introduced in the QLoRA paper, designed for normally distributed weights, is abbreviated ___."
    accepted: ["NF4", "NormalFloat", "NormalFloat 4", "4-bit NormalFloat", "NormalFloat4"]
---
## What it is

**QLoRA** combines two ideas from earlier lessons. From **LoRA** it takes small trainable adapter matrices on top of a frozen base model. From **quantization** it takes the trick of storing the base model's weights in very few bits. In QLoRA the frozen base model is stored in **4-bit**, and the LoRA adapters are trained on top of it. Gradients (the signals that say how to change each trainable weight) are passed backwards *through* the quantized base model into the adapters.

The name comes from the paper "QLoRA: Efficient Finetuning of Quantized LLMs" by Dettmers and colleagues.

## Why it matters

With LoRA alone, the base model still has to sit in memory at 16 bits. The QLoRA paper says regular 16-bit fine-tuning of a 65-billion-parameter model needs more than 780 GB of GPU memory. The authors report that QLoRA brings the average requirement to under 48 GB without degrading predictive performance compared with a 16-bit fully fine-tuned baseline in their experiments. That made fine-tuning even the largest openly available models of the time possible on a single GPU.

Treat those figures as results of the paper's setup, not a promise for every model and task.

## When to use it

- A model fits for inference but not for LoRA training at 16 bits on your GPU.
- You want to fine-tune a large model on modest hardware and accept a slower, more intricate setup.
- You are already comfortable with LoRA and want to cut the memory of the frozen base.

If the 16-bit base already fits comfortably, plain LoRA is simpler. If you only need to run a model, quantization alone is enough; QLoRA is about *training* with a compressed base.

## How it works

QLoRA keeps two data types: a low-precision **storage** type (usually 4-bit) and a **computation** type (usually BFloat16, a 16-bit format). Whenever a quantized weight tensor is used, it is dequantized to the computation type and the matrix multiplication runs in 16-bit. Only the adapters get updated; the 4-bit base is never trained.

The paper adds three memory savers:

1. **4-bit NormalFloat (NF4)** is a 4-bit data type built for weights that follow a zero-centred normal distribution, which pre-trained weights usually do. Weights are rescaled by their largest absolute value so they fit its range.
2. **Double quantization** quantizes the quantization constants (the per-block scales) a second time.
3. **Paged optimizers** use NVIDIA unified memory, which transfers data automatically between CPU and GPU memory, so that occasional memory spikes do not cause out-of-memory crashes.

The paper also places adapters at every layer rather than only a few, which it credits for avoiding almost all of the accuracy trade-off.

## Types and variants

| Setup | Base model stored as | What is trained | Best when |
|---|---|---|---|
| Full fine-tuning | 16-bit | all weights | plenty of memory, maximum flexibility |
| LoRA | 16-bit, frozen | adapters | base fits in memory |
| QLoRA | 4-bit, frozen | adapters | base barely fits or does not fit at 16-bit |

Hugging Face exposes the 4-bit settings through `BitsAndBytesConfig`: `load_in_4bit`, `bnb_4bit_quant_type="nf4"`, `bnb_4bit_compute_dtype` (bfloat16 is suggested for speed) and `bnb_4bit_use_double_quant`. The docs recommend NF4 for training 4-bit base models and warn that 4-bit and 8-bit training is supported only for training *extra* parameters. PEFT also describes LoftQ initialization, which sets the adapter's starting values to reduce the quantization error.

## Worked example

Estimating weight memory for a 7-billion-parameter model (an illustrative size) from the formulas in the paper. Memory in bytes is parameters × bits ÷ 8.

| Storage | Bits per parameter | Weight memory |
|---|---|---|
| 16-bit | 16 | 14.0 GB |
| 4-bit values only | 4 | 3.5 GB |
| 4-bit + 32-bit scale per 64 weights | 4 + 32/64 = 4.5 | 3.94 GB |
| 4-bit + double quantization | 4 + 8/64 + 32/(64·256) ≈ 4.127 | 3.61 GB |

The paper quotes this scale overhead: 0.5 bits per parameter drops to about 0.127, a saving of about 0.373 bits (roughly 3 GB for a 65B model). Add adapters at about 0.2% of the model, roughly 14 million values at 2 bytes each, which is only about 28 MB. The weight total is about 3.64 GB, around a quarter of the 16-bit figure.

That is only the weights. The paper's own 7B measurement is 5,048 MB for the 4-bit base, above this estimate, so measure with `get_memory_footprint()` for your setup. Activation gradients and optimizer state also need memory.

## Common mistakes

- **Expecting training to be free.** The paper notes that most fine-tuning memory goes to activation gradients, not the LoRA parameters. QLoRA shrinks the stored base, not the work of training.
- **Assuming 4-bit is always faster.** Each quantized tensor is dequantized before the multiplication, which is extra work. 4-bit storage is mainly a memory saving, not a guaranteed speed-up, so measure.
- **Trusting leaderboards.** The authors report that current chatbot benchmarks are not trustworthy for judging chatbot quality. Test on your own task.
- **Training the quantized weights.** Only the extra adapter parameters are trained.
- **Neglecting data.** The authors found that data quality mattered far more than dataset size.

## Key takeaways

- QLoRA stores the frozen base model in 4-bit and trains LoRA adapters through it.
- Weights are dequantized to a 16-bit computation type for each matrix multiplication; only adapters are updated.
- NF4, double quantization and paged optimizers each remove a different source of memory use.
- Estimating weight memory is easy (parameters × bits ÷ 8); the real footprint also includes activations and optimizer state, so measure it.
