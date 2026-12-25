---
id: grounding-with-ids
world: llms
title: Grounding with IDs
prerequisites: [hallucinations, structured-outputs]
difficulty: intermediate
lab: null
sources:
  - {title: "Claude docs: Citations", url: "https://platform.claude.com/docs/en/build-with-claude/citations"}
  - {title: "OpenAI docs: Structured Outputs", url: "https://developers.openai.com/api/docs/guides/structured-outputs"}
  - {title: "Claude docs: Reduce hallucinations", url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations"}
last_verified: 2026-12-25
questions:
  - id: q-grounding-with-ids-1
    type: multiple_choice
    prompt: "You sent passages with ids doc-1 to doc-5. The model's answer cites doc-9. What should your code conclude?"
    options:
      - "The model found extra knowledge, so accept the answer"
      - "The id is a fabricated reference: reject or retry, because it is not among the ids you sent"
      - "The citation is fine, since ids are only labels"
      - "The answer is correct, because doc-9 sounds plausible"
    correct: 1
  - id: q-grounding-with-ids-2
    type: ordering
    prompt: "Order the steps of an id-grounded answer pipeline."
    items:
      - "Assign each passage a unique id when building the prompt"
      - "Ask the model to answer and list the ids it used"
      - "Check that every returned id is one you actually sent"
      - "Look up the passage text by id to show or verify the evidence"
  - id: q-grounding-with-ids-3
    type: fill_blank
    prompt: "Your code should check that every id the model returns is in the set of ids you ___ in the prompt."
    accepted: [sent, provided, supplied, gave, included, passed, put]
  - id: q-grounding-with-ids-4
    type: multiple_choice
    prompt: "A returned id passes your validity check. What does that tell you?"
    options:
      - "The claim is guaranteed to be true"
      - "The model read the whole passage"
      - "The pointer is real, but you still need to confirm the passage actually supports the claim"
      - "The model did not hallucinate anything in the answer"
    correct: 2
---
**Grounding with IDs** means giving every piece of source material a stable identifier, asking the model to name the identifiers it relied on, and then checking those identifiers in code. It turns "trust me" into "here is where to look".

## Why it matters

A model can state a claim fluently with no support (see Hallucinations). If the answer carries the ids of its sources, a user or program can open the passage and check. It also lets you reject answers that point at nothing.

## How it works

1. When building the prompt, label each passage, for example `doc-1`, `doc-2`.
2. Ask for an answer plus the ids used, ideally in a fixed shape (see Structured Outputs):

```json
{"answer": "Refunds take 5 business days.", "source_ids": ["doc-2"]}
```

3. In code, check that every returned id is among the ids you sent. An unknown id is a fabricated reference: retry or discard.
4. Resolve each id back to the passage text from your own store and show it next to the answer.

With schema-constrained output you can go further. OpenAI's docs say Structured Outputs makes required fields and enum values follow your JSON Schema, so an `enum` of the ids you sent can keep the model from emitting any other id. The same docs remind you that your application still has to validate business rules the schema does not express.

## Provider-built citations

Some APIs do the pointing for you. Claude's citations feature returns, for each cited claim, the document index (0-indexed over the documents in the request) and the location inside it, such as a character range. Claude's docs say these pointers are guaranteed to reference the provided documents, but also that the API does not guarantee every field has a value and a citation, so you should check that. Note that Claude's docs say citations cannot be combined with structured outputs in the same request (it returns an error), so pick one approach or parse plain-text answers instead.

## Common mistakes

- **Treating a valid id as proof.** A real id only shows the pointer exists. The passage may not support the claim, so check support (for example, with the quote-then-verify technique from Hallucinations).
- **Unstable ids.** If ids change between requests or between your index and your prompt, lookups point at the wrong text. Generate ids once and keep them.
- **Letting the model write the id or the quote from memory.** Prefer ids you assigned and text you retrieve yourself.
