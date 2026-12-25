---
id: hallucinations
world: llms
title: Hallucinations
prerequisites: [context-windows]
difficulty: beginner
lab: null
sources:
  - {title: "Kalai et al.: Why Language Models Hallucinate (arXiv:2509.04664)", url: "https://arxiv.org/abs/2509.04664"}
  - {title: "Claude docs: Reduce hallucinations", url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations"}
last_verified: 2026-12-25
questions:
  - id: q-hallucinations-1
    type: multiple_choice
    prompt: "Which best describes a hallucination?"
    options:
      - "The model refuses to answer a question"
      - "The model outputs fluent, plausible text that is false or not supported by the provided context"
      - "The model runs out of room in its context window"
      - "The model repeats the user's question back"
    correct: 1
  - id: q-hallucinations-2
    type: fill_blank
    prompt: "A technique that reduces, but does not eliminate, hallucinations is to give the model explicit permission to say \"I ___ know\" when unsure."
    accepted: [don't, dont, do not]
  - id: q-hallucinations-3
    type: ordering
    prompt: "Order the quote-first workflow for answering from a long document."
    items:
      - "Provide the document in the prompt"
      - "Ask the model to extract word-for-word quotes relevant to the question"
      - "Ask it to answer using only those quotes"
      - "Check each claim against a supporting quote and drop unsupported ones"
---
A **hallucination** is output that sounds confident and fluent but is false, or is not supported by the context you gave the model. Claude's docs describe it as text that is factually incorrect or inconsistent with the given context.

## Why it happens

A language model is trained to produce plausible text, not to look facts up. One research paper (Kalai et al., 2025) argues that hallucinations arise because, when true and false statements are hard to tell apart, a model that guesses will sometimes state something wrong, and because training and evaluation commonly reward guessing over admitting uncertainty, much like a student who always writes *something* on an exam. This is one proposed explanation; the authors note that hallucinations persist even in state-of-the-art systems.

## Why it matters

A hallucinated citation, API name, legal clause or number can look just like a correct one. If you ship it without checks, users get wrong answers delivered with confidence.

## How to reduce it

Claude's docs list practical techniques, all of which work by constraining the model to evidence:

- **Allow uncertainty.** Tell the model it may answer that it does not have enough information.
- **Quote first.** For long documents, have the model extract word-for-word quotes, then answer using only those quotes.
- **Cite and verify.** Ask for a supporting quote for every claim, and retract any claim that has none.
- **Restrict the knowledge.** Instruct it to use only the provided documents, not its general knowledge.
- **Compare runs.** Ask the same question several times; inconsistent answers can signal hallucination.

Example prompt line: *"Answer only from the report below. If the report does not say, reply 'Not stated in the report'."*

## Common mistakes

- Judging an answer by how confident it sounds. Fluency says nothing about truth.
- Believing the problem is solved once documents are supplied. The docs say these techniques significantly reduce hallucinations but do not eliminate them, so validate critical outputs, especially for high-stakes decisions.
- Hiding the evidence from the user. Showing sources makes errors catchable (see Grounding with IDs).
