---
id: citations
world: rag
title: Citations
prerequisites: [metadata-filtering]
difficulty: intermediate
lab: null
sources:
  - {title: "Claude docs: Citations", url: "https://platform.claude.com/docs/en/build-with-claude/citations"}
  - {title: "LangChain docs: Improve retrieval quality (source metadata in retrieval tools)", url: "https://docs.langchain.com/oss/python/langchain/retrieval-optimization.md"}
last_verified: 2026-12-25
questions:
  - id: q-citations-1
    type: multiple_choice
    prompt: "The model's answer cites [doc7#c2], but your retrieval step only returned chunks doc3#c1, doc3#c4 and doc9#c2. What should your code do?"
    options:
      - "Accept it, because the model would not invent an id"
      - "Flag or drop the citation, because the id is not in the retrieved set"
      - "Search the whole database for doc7 and show it anyway"
      - "Lower the temperature and show the answer as is"
    correct: 1
  - id: q-citations-2
    type: ordering
    prompt: "Order a citation-checked RAG answer flow."
    items:
      - "Retrieve chunks, each carrying a stable id and source metadata"
      - "Put the ids next to each chunk in the prompt and ask the model to cite them"
      - "Parse the cited ids out of the model's answer"
      - "Check every cited id against the retrieved set"
      - "Map valid ids back to titles or links to show the user"
  - id: q-citations-3
    type: fill_blank
    prompt: "Before showing a citation, verify that its id is in the ___ set that was actually sent to the model."
    accepted: ["retrieved", "retrieved chunk", "retrieved chunks", "context"]
  - id: q-citations-4
    type: multiple_choice
    prompt: "Every cited id passes the membership check. What has that proven?"
    options:
      - "Only that each id names a chunk the model was given; not that the chunk supports the claim"
      - "That every claim in the answer is true"
      - "That the model read the whole chunk"
      - "That the answer needs no further evaluation"
    correct: 0
---
A **citation** ties a statement in an answer to the source passage it came from, so a reader can check it. In RAG this matters because the answer is only as trustworthy as the retrieved evidence, and users, auditors and you yourself need a way to verify it.

## How to build it

1. **Give every chunk an id and source info at ingestion.** For example `handbook-2024#p12-c3`, plus metadata such as title, page or URL. Metadata is what lets you turn an id back into something a human can open.
2. **Show the ids to the model.** Format each retrieved chunk with its id and ask for citations in a fixed pattern:

```text
[handbook-2024#p12-c3] Refunds are issued within 14 days...
[faq#q7-c1] Gift cards cannot be refunded...

Answer using only the chunks above. After each claim, cite the id in
square brackets, like [faq#q7-c1]. If the chunks do not answer it, say so.
```

3. **Verify in code. Do not just trust the model.** Parse the ids from the answer and compare them with the ids you sent:

```python
cited = set(re.findall(r"\[([^\]]+)\]", answer))
unknown = cited - {c.id for c in retrieved}
if unknown:
    ...  # drop those citations, regenerate, or flag the answer
```

4. **Render** valid ids as links or titles using the stored metadata.

## Provider-native citations

Some APIs can do the bookkeeping for you. Anthropic's citations feature, for instance, takes your documents (or your own chunks) with citations enabled and returns, per claim, a pointer such as a page range, character range or content-block index, with the cited text extracted by the API. Its docs say these are valid pointers into the documents you supplied, and suggest putting each RAG chunk into its own document so sentences within it can be cited (or using custom content documents to control the granularity yourself). Check your provider's current docs for supported formats and limits.

## Common mistake

Treating "the id exists" as "the claim is supported". Membership checks catch invented or stale ids, but a model can still attach a real id to a statement that chunk does not make. For higher stakes, also check support: ask the model to quote a short span and verify the quote appears verbatim in the chunk, or run an entailment or grading step, and measure how often cited chunks truly support claims.
