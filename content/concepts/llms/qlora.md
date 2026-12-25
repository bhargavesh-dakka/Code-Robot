---
id: qlora
world: llms
title: QLoRA
prerequisites: [fine-tuning-with-lora, quantization]
difficulty: advanced
lab: null
sources:
  - {title: "Dettmers et al., QLoRA: Efficient Finetuning of Quantized LLMs", url: "https://arxiv.org/abs/2305.14314"}
  - {title: "Hugging Face Transformers: bitsandbytes", url: "https://huggingface.co/docs/transformers/main/en/quantization/bitsandbytes"}
last_verified: 2026-12-25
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
**QLoRA** combines two ideas you have already met: LoRA adapters for training and quantization for memory. The pre-trained model is **frozen and stored in 4-bit**, and small LoRA adapters are trained on top. Gradients are backpropagated *through* the quantized base model into the adapters.

## Why it matters

Regular 16-bit fine-tuning of a 65B-parameter model needs more than 780 GB of GPU memory, according to the QLoRA paper. The authors report that QLoRA brings that to under 48 GB while matching 16-bit fine-tuning results in their experiments, which made fine-tuning very large open models possible on a single GPU. Check the paper's setup before assuming the same holds for your model and task.

## How it works

QLoRA keeps two data types: a low-precision **storage** type (usually 4-bit) and a **computation** type (usually BFloat16). Whenever a quantized weight is needed, it is dequantized to the computation type and the matrix multiplication runs in 16-bit. Only the adapters receive updates.

The paper adds three memory savers:

- **4-bit NormalFloat (NF4):** a 4-bit data type designed for weights that follow a zero-centred normal distribution, which pre-trained weights usually do.
- **Double quantization:** the block-wise scales (quantization constants) are quantized a second time, saving about 0.37 bits per parameter on average, around 3 GB for a 65B model.
- **Paged optimizers:** optimizer state can move between GPU and CPU memory, preventing out-of-memory crashes from occasional spikes.

The paper also puts adapters at every layer rather than only a few, which it credits with recovering full 16-bit performance.

## In code

With Hugging Face, you load the model with a `BitsAndBytesConfig`, then attach LoRA through PEFT:

```python
BitsAndBytesConfig(
    load_in_4bit=True,
    bnb_4bit_quant_type="nf4",
    bnb_4bit_compute_dtype=torch.bfloat16,
    bnb_4bit_use_double_quant=True,
)
```

The docs warn that 4-bit and 8-bit training is supported only for training *extra* parameters, such as adapters, not the quantized weights themselves.

## Trade-offs and mistakes

- Quantization adds rounding error, and Hugging Face's docs note that weight-only methods save memory without always being faster, because dequantizing adds work.
- Benchmarks can mislead: the authors themselves report that current chatbot benchmarks are not trustworthy for judging chatbot quality. Test on your own task.
