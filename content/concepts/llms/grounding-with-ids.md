---
id: grounding-with-ids
world: llms
title: Grounding with IDs
prerequisites: [hallucinations, structured-outputs]
difficulty: intermediate
lab: grounding-with-ids-lab
sources:
  - {title: "Claude docs: Citations", url: "https://platform.claude.com/docs/en/build-with-claude/citations"}
  - {title: "OpenAI docs: Structured model outputs", url: "https://developers.openai.com/api/docs/guides/structured-outputs"}
  - {title: "Claude docs: Reduce hallucinations", url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations"}
last_verified: 2026-12-28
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
## What it is

**Grounding with IDs** means giving every piece of source material a stable identifier (an **ID**, such as `doc-2`), asking the model to name the IDs it relied on, and then checking those IDs in code. **Grounding** is tying an answer to evidence you supplied instead of to the model's memory. The pattern turns "trust me" into "here is where to look".

Key terms:

- **Passage or chunk:** one piece of source text, small enough to inspect.
- **Citation:** a pointer from a claim in the answer to the passage that supports it.
- **Quote:** the exact words from the passage that back the claim.
- **Fabricated reference:** an ID or quote that is not in what you sent.

## Why it matters

A model can state a claim fluently with no support (see Hallucinations). If each claim carries the ID of its source, a user or a program can open the passage and check. It also lets you reject answers that point at nothing. Claude's docs recommend making answers auditable by requiring a supporting quote for each claim and retracting claims that have none.

Without IDs, the only way to check an answer is to re-read all the sources yourself.

## When to use it

Use it when answers must be verifiable: question answering over documents, search or retrieval-based assistants, policy and support bots, research summaries. It is especially useful when you retrieve chunks from a store, because you already have chunk IDs.

Skip it for open-ended chat, creative tasks, or when there is no source material to point at.

## How it works

1. **Label.** When building the prompt, give each passage a unique ID and keep a lookup table from ID to text in your own system.
2. **Ask.** Request an answer plus the IDs (and ideally short quotes) used, in a fixed shape (see Structured Outputs):

```json
{"claims": [
  {"text": "Refunds take 5 business days.", "source_id": "doc-2", "quote": "5 business days"}
]}
```

3. **Check IDs.** Every returned ID must be one you sent. An unknown ID is a fabricated reference: retry or discard.
4. **Check quotes.** Look up the cited passage by ID in your own store and confirm the quote actually occurs in it.
5. **Show the evidence.** Display the passage next to the answer.

With schema-constrained output you can go further. OpenAI's docs say Structured Outputs makes required fields and enum values follow your schema, so an `enum` of the IDs you sent can stop the model emitting any other ID. The same docs remind you that your application must still validate rules the schema does not express, such as whether the quote really supports the claim.

## Types and variants

| Approach | Who produces the pointer | Notes |
|---|---|---|
| Prompt-based IDs (this lesson) | The model writes IDs and quotes; you verify | Works with any model; you own the checks |
| Provider citations | The API returns the pointer | Claude's citations feature returns document index (0-indexed), plus a location such as a character range or page |
| Quote-then-answer | Model extracts quotes first, then answers from them | Technique from Claude's hallucination guide |

Claude's docs state that, because the API parses citations itself and extracts `cited_text`, citations are guaranteed to contain valid pointers to the provided documents, and `cited_text` does not count toward output tokens. Plain text and PDFs are chunked into sentences by default; if you want to cite your own RAG chunks, you can supply each chunk as its own document or as custom content. The same docs also say citations cannot be combined with structured outputs in the same request, so pick one approach.

## Worked example

Chunks you sent:

- `doc-1`: "Shipping is free over 50 dollars."
- `doc-2`: "Refunds take 5 business days after approval."

The model returns three claims. Your code checks each:

| Claim | `source_id` | Quote | Result |
|---|---|---|---|
| "Refunds take 5 business days." | `doc-2` | "5 business days" | OK: the quote occurs in `doc-2` |
| "Shipping is always free." | `doc-1` | "always free" | Quote not found in `doc-1` |
| "Gift cards never expire." | `doc-9` | "never expire" | Unknown ID: `doc-9` was never sent |

Only the first claim survives. Matching ignores letter case and extra spaces so harmless formatting differences do not fail it. The sandbox lab has you write these checks, including the cases where the quote exists but in a different chunk than the one cited.

## Common mistakes

- **Treating a valid ID as proof.** A real ID shows only that the pointer exists. The passage may not support the claim, so check the quote and, for important claims, the meaning.
- **Checking the quote against all sources.** Search only in the cited passage, or a quote from another chunk will pass wrongly.
- **Unstable IDs.** If IDs change between your index and your prompt, lookups return the wrong text. Generate IDs once and keep them.
- **Trusting a model-written quote without a lookup.** Compare it with text you retrieved yourself.
- **Accepting answers with no citations.** Decide what to do with claims that cite nothing; the safest default is to reject or flag them.

## Key takeaways

- Give each passage a stable ID, ask for IDs and quotes in a fixed shape, and verify them in code.
- An ID that was never sent is a fabricated reference; a quote must occur in the cited passage.
- A valid pointer does not prove the claim is supported, so check the passage.
- Providers such as Claude can return citations for you, but that feature cannot be combined with structured outputs.
