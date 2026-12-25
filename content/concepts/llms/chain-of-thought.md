---
id: chain-of-thought
world: llms
title: Chain of Thought
prerequisites: [prompt-engineering]
difficulty: intermediate
lab: null
sources:
  - {title: "Wei et al.: Chain-of-Thought Prompting Elicits Reasoning in Large Language Models (arXiv:2201.11903)", url: "https://arxiv.org/abs/2201.11903"}
  - {title: "Kojima et al.: Large Language Models are Zero-Shot Reasoners (arXiv:2205.11916)", url: "https://arxiv.org/abs/2205.11916"}
  - {title: "Claude docs: Thinking pricing", url: "https://platform.claude.com/docs/en/build-with-claude/thinking/pricing"}
last_verified: 2026-12-25
questions:
  - id: q-chain-of-thought-1
    type: fill_blank
    prompt: "In chain-of-thought prompting, the model writes out ___ reasoning steps before giving its final answer."
    accepted: [intermediate, step-by-step, step by step, multiple, several]
  - id: q-chain-of-thought-2
    type: match_pairs
    prompt: "Match each technique to how it elicits reasoning."
    pairs:
      - ["Few-shot chain of thought", "Provide worked examples that include their reasoning steps"]
      - ["Zero-shot chain of thought", "Add an instruction such as \"Let's think step by step\" with no examples"]
      - ["Reasoning models", "Generate internal reasoning on their own before answering"]
  - id: q-chain-of-thought-3
    type: multiple_choice
    prompt: "What is the main cost of asking a model to reason step by step?"
    options:
      - "It always lowers accuracy"
      - "It makes the context window smaller"
      - "It generates extra tokens, which adds cost and latency"
      - "It prevents the model from using examples"
    correct: 2
---
**Chain of thought (CoT)** means getting a model to produce intermediate reasoning steps before its final answer, instead of jumping straight to it. Multi-step problems such as arithmetic, logic puzzles and planning are the typical use.

## Why it matters

The original paper (Wei et al., 2022) showed that prompting a sufficiently large model with a few examples that include their reasoning steps improved performance on arithmetic, commonsense and symbolic reasoning tasks. A follow-up (Kojima et al., 2022) found that no examples are needed: simply adding "Let's think step by step" before the answer improved accuracy substantially across several reasoning benchmarks, for the models they tested.

## How it works

The model is prompted to write its working first and give the final answer afterwards, so the answer can follow from the steps it has just written rather than being produced in one jump.

Example:

```text
Q: A shop sells pens 3 for $2. How much do 12 pens cost?
Think step by step, then give the final answer on its own line.

A: 12 pens is 4 groups of 3 pens. Each group costs $2, so 4 x $2 = $8.
Final answer: $8
```

Two prompting styles:

- **Few-shot CoT:** include worked examples whose answers show the reasoning.
- **Zero-shot CoT:** add an instruction to reason step by step.

## Built-in reasoning

Many providers now offer models that reason internally before answering (the next lessons cover them). Claude's docs say the tokens used for thinking are billed as output tokens even if the response does not show them. You do not always need to write a CoT prompt for such models; check the provider's guidance for the model you use.

## Trade-offs and mistakes

- **Cost and latency.** More generated tokens means a larger bill and slower responses. Claude's docs note that `max_tokens` caps thinking and answer text together, so set it high enough to leave room for the answer.
- **Not always needed.** For simple lookups or classification, step-by-step reasoning adds cost with little benefit. Test with and without it.
- **Model size matters.** The original paper's finding was for sufficiently large models; do not assume small models benefit the same way.
- **Written reasoning is not proof.** A fluent chain of steps can still contain a wrong step or a wrong final answer, so verify important results.
