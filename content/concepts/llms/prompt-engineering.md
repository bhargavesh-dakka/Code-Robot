---
id: prompt-engineering
world: llms
title: Prompt Engineering
prerequisites: [context-windows]
difficulty: beginner
lab: null
sources:
  - {title: "OpenAI docs: Prompt engineering", url: "https://platform.openai.com/docs/guides/prompt-engineering"}
  - {title: "Claude docs: Prompting best practices", url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices"}
  - {title: "Claude docs: Prompt engineering overview", url: "https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview"}
  - {title: "Gemini API docs: Prompt design strategies", url: "https://ai.google.dev/gemini-api/docs/prompting-strategies"}
last_verified: 2026-12-25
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
---
**Prompt engineering** is the craft of writing instructions so that a model reliably produces output that meets your requirements. A **prompt** is everything you send to guide the model: the instructions, any context or documents, examples and the question itself.

## Why it matters

Model output is not deterministic, so a vague prompt gives uneven results. Writing instructions the model can follow consistently is the first lever you control. Vendors also note that not every problem is a prompting problem; sometimes choosing a different model is the easier fix.

## How it works

Habits drawn from the vendors' guides:

- **Be clear and direct.** State the task, the output format and any constraints. A useful test: show your prompt to a colleague who has no context. If they would be confused, the model likely will be too.
- **Explain why.** Reasons help the model generalize. "Your reply will be read aloud, so avoid ellipses" works better than a bare "never use ellipses".
- **Show examples** of the output you want (next lessons cover this).
- **Separate the parts.** Use headings, Markdown or XML-style tags to mark where instructions end and pasted documents begin.
- **Put long documents first and the question last** when the input is large. Claude's guide reports this can improve results.
- **Treat it as iterative.** Prompt design is trial and refinement, not a one-shot.

```text
Weak  : Summarize this.
Better: Summarize the article below in 3 bullet points for a busy
        executive. Use plain language, no jargon, max 20 words per bullet.
        <article> ... </article>
```

Before polishing wording, Claude's overview advises having success criteria and a way to test against them. Without that you cannot tell whether a change helped.

## A common mistake

Tuning a prompt by feel on one or two examples and assuming it will hold. Behaviour can differ between model types and even between snapshots of the same model, so OpenAI recommends pinning a specific model snapshot in production and keeping evaluations that you can re-run when the prompt or model changes.
