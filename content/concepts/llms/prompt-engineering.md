---
id: prompt-engineering
world: llms
title: Prompt Engineering
prerequisites: [context-windows]
difficulty: beginner
lab: prompt-engineering-lab
sources:
  - {title: "OpenAI docs: Prompt engineering", url: "https://developers.openai.com/api/docs/guides/prompt-engineering"}
  - {title: "Claude docs: Prompting best practices", url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices"}
  - {title: "Claude docs: Prompt engineering overview", url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview"}
  - {title: "Gemini API docs: Prompt design strategies", url: "https://ai.google.dev/gemini-api/docs/prompting-strategies"}
last_verified: 2026-12-28
questions:
  - id: q-prompt-engineering-1
    type: ordering
    prompt: "Order a sensible prompt-improvement loop."
    items:
      - "Define what a good result looks like"
      - "Write a first draft prompt"
      - "Run it on test inputs and compare against your criteria"
      - "Revise the prompt and test again"
  - id: q-prompt-engineering-2
    type: multiple_choice
    prompt: "Your prompt says only \"Summarize this.\" and the summaries vary wildly in length and style. What is the most direct fix?"
    options:
      - "Make the prompt shorter so there is less to misread"
      - "Wait for the next model update to fix it"
      - "Specify the length, format and audience"
      - "Switch to a model with a bigger context window"
    correct: 2
  - id: q-prompt-engineering-3
    type: fill_blank
    prompt: "Prompt engineering is an ___ process: you revise the prompt based on the outputs you actually observe."
    accepted: [iterative, "iterative and empirical", "trial-and-error"]
  - id: q-prompt-engineering-4
    type: multiple_choice
    prompt: "You send a very long report plus a one-line question. Which layout do the Claude and Gemini guides recommend?"
    options:
      - "Report first, in tags; question last"
      - "Question first, report after it"
      - "Question repeated before every page"
      - "No report; rely on training data"
    correct: 0
---
## What it is

A **prompt** is everything you send to a language model for one request: the instructions, any documents or data, examples, and the question itself. **Prompt engineering** is the craft of writing that input so the model consistently produces output that meets your requirements. OpenAI's guide describes it as a mix of art and science, because model output is non-deterministic: the same prompt can give different answers on different runs.

Two terms used below. A **message role** says who a message comes from (for example the developer who wrote the app, or the end user). A **delimiter** is a marker such as a Markdown heading or an XML-style tag (`<context>...</context>`) that shows where one part of a prompt ends and the next begins.

## Why it matters

The prompt is the main lever you control. A vague prompt forces the model to guess your format, length, audience and goal, so results vary and quietly miss what you needed. Anthropic's guidance compares a model to a brilliant new employee who lacks context on your norms: the less you explain, the more it has to guess.

It is also a cheap lever. You can rewrite a prompt in minutes, with no training and no new infrastructure. But it is not always the right lever; Claude's overview notes that latency and cost are sometimes easier to improve by choosing a different model.

## When to use it

Reach for prompt engineering when:

- an output is the wrong shape (too long, wrong format, wrong tone);
- results are inconsistent between runs or inputs;
- the model lacks information you could simply provide.

Skip heavy prompt work when you cannot say what "good" looks like. Claude's overview assumes you already have success criteria and a way to test against them; without those you cannot tell whether a change helped. If the real problem is speed, cost or raw capability, consider another model first.

## How it works

You do not change the model. You change its input, then observe the result. The habits that the vendor guides share:

1. **Be clear and direct.** State the task, the output format and any constraints. Test: hand the prompt to a colleague with no context. If they would be confused, the model likely will be too.
2. **Add context and reasons.** Give the model information instead of assuming it has it. Claude's example: "your reply will be read aloud by a text-to-speech engine, so avoid ellipses" lets the model generalize better than a bare "never use ellipses".
3. **Say what to do, not only what to avoid.** Claude's guide suggests asking for "smoothly flowing prose paragraphs" instead of "do not use markdown".
4. **Separate the parts.** OpenAI suggests Markdown and XML tags to mark boundaries. Google's Gemini 3 guidance advises choosing one structure and using it consistently within a prompt. Define any ambiguous terms.
5. **Order the material.** For long inputs, Claude's guide and Google's Gemini 3 guidance both advise putting the documents first and the question or instruction at the end. Claude reports that queries at the end improved quality by up to 30 percent in its tests, especially for complex multi-document inputs. Gemini's guide also suggests experimenting with content order. OpenAI describes a developer message as identity, instructions, examples, then context, usually in that order though the best order varies by model.
6. **Iterate against criteria.** Try a rephrasing, run it on test inputs, compare with your criteria, revise.

## Types and variants

| Technique | What you change | Trade-off |
|---|---|---|
| Zero-shot instruction | Only describe the task | Short, but leaves format and edge cases to the model |
| Few-shot examples | Add input/output examples | Steers format strongly, costs tokens (next lessons) |
| Role / system prompt | Standing rules and persona | Reusable, but still guidance, not a guarantee |
| Added context (including retrieval) | Supply the facts the model needs | Better grounding, uses context-window space |
| Prompt chaining | Split a big task into steps, each output feeding the next | More calls, but each prompt is simpler (Gemini's guide) |

Different model types can also want different prompts. OpenAI notes that reasoning models and general GPT models may need prompting differently, and that even snapshots of one model family can behave differently.

## Worked example

Start with the weak prompt `Summarize this.` Check it against four parts: role, task, context, format.

```text
parts present : task
parts missing : role, context, format
```

Rebuild it with all four parts, putting the document before the instruction:

```text
Role: You write briefings for busy executives.

<context>
Q3 sales rose 8% over Q2. Costs stayed flat. The Berlin office closed in September.
</context>

Task: Summarize the article in 3 bullet points.

Format: Plain language, at most 20 words per bullet.
```

Now no part is missing, the format is measurable (3 bullets, at most 20 words each) and the context is fenced off. That does not prove the prompt works. Next, run it on several different articles and check each answer against your criteria: exactly 3 bullets, none over 20 words, no invented facts. The lab for this lesson builds this assembler and checker in code.

## Common mistakes

- **Tuning by feel on one or two examples.** One good output proves little; keep a set of test inputs.
- **Vague requests.** "Make it good" or "summarize this" leaves length, audience and format to chance.
- **Mixing instructions with data.** Without delimiters, the model may misread where your instructions end and the pasted material begins.
- **Assuming a prompt transfers.** A prompt tuned for one model may behave differently on another or on a newer snapshot. OpenAI recommends pinning a specific model snapshot in production and keeping evaluations you can re-run.
- **Putting the question ahead of a huge document.** For long inputs, Claude and Gemini both advise placing it at the end.
- **Keeping prompts as untracked text.** OpenAI recommends storing production prompts in code, with tests, review and gradual rollout.

## Key takeaways

- A prompt is all the input you send; prompt engineering is writing it so results are consistent and meet your requirements.
- Be specific about task, format and constraints, give context and reasons, and separate the parts with consistent delimiters.
- For long inputs, put the material first and the question last, then test whether that order helps your model.
- Define success criteria first, then iterate against them on many inputs, not one.
