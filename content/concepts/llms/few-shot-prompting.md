---
id: few-shot-prompting
world: llms
title: Few-shot Prompting
prerequisites: [prompt-engineering]
difficulty: beginner
lab: few-shot-prompting-lab
sources:
  - {title: "OpenAI docs: Prompt engineering (few-shot learning)", url: "https://developers.openai.com/api/docs/guides/prompt-engineering"}
  - {title: "Claude docs: Prompting best practices (use examples effectively)", url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices"}
  - {title: "Gemini API docs: Prompt design strategies (zero-shot vs few-shot)", url: "https://ai.google.dev/gemini-api/docs/prompting-strategies"}
  - {title: "Gemini API docs: Long context (many-shot in-context learning)", url: "https://ai.google.dev/gemini-api/docs/long-context"}
last_verified: 2026-12-28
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
  - id: q-few-shot-prompting-4
    type: match_pairs
    prompt: "Claude's guide says good examples have three qualities. Match each quality with what it means."
    pairs:
      - ["Relevant", "Mirrors the inputs you actually expect"]
      - ["Diverse", "Covers edge cases so the model does not copy an accident"]
      - ["Structured", "Wrapped in tags so they are distinct from instructions"]
---
## What it is

**Few-shot prompting** means putting a handful of worked examples in the prompt, each one an input paired with the output you want, before the real input. A **shot** is one example. A prompt with instructions but no examples is **zero-shot**; with one example it is **one-shot**.

The model's weights do not change. The examples are just more text in the request, and the model picks up the pattern from them while it reads. This is sometimes called **in-context learning**: it learns for this request only, from what is in the context window.

## Why it matters

Some requirements are hard to describe but easy to show: an exact output format, a tone, how to label a borderline case. OpenAI describes few-shot learning as steering a model toward a task with a few input/output examples instead of fine-tuning it. Claude's guide calls examples one of the most reliable ways to steer format, tone and structure. Google's guide says few-shot prompts are often used to regulate formatting, phrasing, scoping or general patterning of responses, and that if your examples are clear enough you can sometimes remove instructions.

Without examples you leave those details to the model's interpretation, and results can vary between runs.

## When to use it

Reach for examples when:

- you need an exact **output format** (a label set, a JSON shape, a fixed template);
- the task is a **judgement call** with fuzzy boundaries (is this review "Neutral"?);
- written instructions have not produced consistent results.

You can skip them for simple, well-defined requests that the instructions already cover. Vendors differ in emphasis: Google recommends always including examples, while other guides treat them as one technique among several. Test both on your own inputs.

## How it works

1. Write a short instruction.
2. Add examples in one **identical layout**. Gemini's guide stresses a consistent format across examples, down to tags, spaces, newlines and separators, because the format you show is the format you get back.
3. Add the real input in the same layout, leaving the output empty for the model to complete.

OpenAI typically places examples in the developer message; Claude suggests wrapping them in `<example>` tags (several in `<examples>`) so they stay distinct from instructions.

```text
Label each review as Positive, Negative or Neutral. Reply with one word.

Input: "Arrived on time and works perfectly."
Output: Positive

Input: "Stopped working after two days."
Output: Negative

Input: "It is a phone charger."
Output: Neutral

Input: "The battery barely lasts an hour."
Output:
```

The model continues the pattern, ideally with `Negative`.

What makes examples good (Claude's guide):

- **Relevant**: close to your real inputs.
- **Diverse**: covers different cases and edge cases, varied enough that the model does not pick up unintended patterns. OpenAI also asks for a diverse range of inputs.
- **Structured**: clearly separated from instructions.

## Types and variants

| Variant | Examples in the prompt | Typical use |
|---|---|---|
| Zero-shot | None | Simple tasks the instruction already explains |
| One-shot | One | Show a format |
| Few-shot | A handful (Claude suggests 3 to 5 as a starting point) | Format, tone and labelling consistency |
| Many-shot | Hundreds or more | Google's long-context page describes it as enabled by very large windows and says it can perform similarly to a fine-tuned model on some tasks |
| Selected examples | Chosen per request from a larger pool | Keeps examples relevant; you must write the selection logic |

More is not automatically better. Google's guide warns that too many examples can make the model overfit its response to them, so experiment with the number. Every example also costs tokens on every request.

## Worked example

You keep a pool of four labelled reviews and want the two most relevant for a new one. Use a toy relevance measure: **word overlap**, the number of distinct words two texts share divided by the number of distinct words in either (lowercased, punctuation ignored).

Query: `The battery barely lasts a day` (6 distinct words).

| Pool example | Label | Shared words | Distinct in either | Overlap |
|---|---|---|---|---|
| The battery died after two days | Negative | the, battery | 10 | 2/10 = 0.2 |
| Battery life is amazing | Positive | battery | 9 | 1/9 = 0.111 |
| It is a phone charger | Neutral | a | 10 | 1/10 = 0.1 |
| Great sound and very comfortable | Positive | none | 11 | 0 |

The top two are the Negative and the Positive battery reviews, a useful mix of labels. The toy measure is crude: it counts filler words like `a` and cannot see that `died` and `stopped working` mean the same thing. Always check the spread of labels you end up with. The lab builds this prompt formatter and selector.

## Common mistakes

- **Accidental patterns.** If all examples share one label, one length or one wording, the model may copy that accident. Mix labels and cases.
- **Inconsistent formatting.** Examples that differ in layout teach a messy output format.
- **Examples that contradict the instructions.** The model has to pick one; keep them consistent.
- **Believing the model was trained on your examples.** It was not. Nothing persists after the request, so send them again next time.
- **Adding examples without testing.** Measure on your own inputs how many help, as the best number depends on the task.
- **Forgetting the cost.** Every example takes context-window tokens on every request.

## Key takeaways

- Few-shot prompting shows the model input/output examples inside the prompt; it does not retrain the model.
- Good examples are relevant, diverse and clearly separated from instructions, and they share one consistent format.
- Start with a few examples and tune the number by testing, because too many can overfit and all of them cost tokens.
- For many requests you can select the most relevant examples per input, but check that your selection still covers different labels.
