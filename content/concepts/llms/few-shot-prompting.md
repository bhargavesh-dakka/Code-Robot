---
id: few-shot-prompting
world: llms
title: Few-shot Prompting
prerequisites: [prompt-engineering]
difficulty: beginner
lab: null
sources:
  - {title: "OpenAI docs: Prompt engineering (few-shot learning)", url: "https://platform.openai.com/docs/guides/prompt-engineering"}
  - {title: "Claude docs: Prompting best practices (use examples effectively)", url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices"}
  - {title: "Gemini API docs: Long context (many-shot in-context learning)", url: "https://ai.google.dev/gemini-api/docs/long-context"}
last_verified: 2026-12-25
questions:
  - id: q-few-shot-prompting-1
    type: multiple_choice
    prompt: "Your three examples are all positive reviews labelled Positive. What risk does this create?"
    options:
      - "The prompt will no longer fit in the context window"
      - "The model may pick up an unintended pattern, such as always answering Positive"
      - "The model's weights will be permanently changed"
      - "The examples will be ignored because they are too similar"
    correct: 1
  - id: q-few-shot-prompting-2
    type: fill_blank
    prompt: "A prompt with instructions but no examples is called ___-shot prompting."
    accepted: [zero, "0"]
  - id: q-few-shot-prompting-3
    type: multiple_choice
    prompt: "What does few-shot prompting change about the model?"
    options:
      - "It retrains the model on your examples"
      - "It updates the tokenizer's vocabulary"
      - "Nothing; the examples are only part of the prompt"
      - "It lowers the model's temperature"
    correct: 2
---
**Few-shot prompting** means including a handful of worked examples, each an input paired with the output you want, inside the prompt. Giving instructions with no examples is **zero-shot**; one example is **one-shot**.

## Why it matters

Some things are hard to describe in words but easy to show: a precise output format, a tone, how to label borderline cases. OpenAI describes few-shot learning as steering the model toward a task with a few input/output examples instead of fine-tuning it; the model picks up the pattern implicitly and applies it to the new input. Claude's guide calls examples one of the most reliable ways to steer format, tone and structure, and says a few well-chosen ones improve accuracy and consistency.

## How it works

You place the examples in the prompt (OpenAI typically puts them in the developer message), then add the real input in the same shape.

```text
Label each review as Positive, Negative or Neutral. Reply with one word.

Review: "Arrived on time and works perfectly."  -> Positive
Review: "Stopped working after two days."       -> Negative
Review: "It is a phone charger."                -> Neutral

Review: "The battery barely lasts an hour."     ->
```

The model continues the pattern, ideally with `Negative`. Good examples are:

- **Relevant**: close to the real inputs you expect.
- **Diverse**: they cover different cases, including edge cases, so the model does not latch onto an accidental pattern.
- **Clearly separated** from the instructions, for example wrapped in `<example>` tags.

Claude's guide suggests 3 to 5 examples as a starting point. The right number depends on your task, so test it. With very long context windows, some providers also describe *many-shot* prompting, with hundreds or more examples, as another option.

## A common mistake

Models can pick up accidental patterns from examples. If all your examples are short, or share the same label, or use one wording, the model may reproduce those accidents. Check that your examples reflect the real spread of inputs, and keep them consistent with your written instructions. Remember that every example also uses up context-window tokens on every request.
