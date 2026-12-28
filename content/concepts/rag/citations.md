---
id: citations
world: rag
title: Citations
prerequisites: [metadata-filtering]
difficulty: intermediate
lab: citations-lab
sources:
  - {title: "Claude docs: Citations", url: "https://platform.claude.com/docs/en/build-with-claude/citations"}
  - {title: "LangChain docs: Improve retrieval quality (source metadata returned by a retrieval tool)", url: "https://docs.langchain.com/oss/python/langchain/retrieval-optimization.md"}
last_verified: 2026-12-28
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
    accepted: ["retrieved", "retrieved chunk", "retrieved chunks", "context", "returned", "provided", "supplied"]
  - id: q-citations-4
    type: multiple_choice
    prompt: "Every cited id passes the membership check. What has that proven?"
    options:
      - "That every claim in the answer is true"
      - "That the model read the whole chunk"
      - "Only that each id names a chunk the model was given; not that the chunk supports the claim"
      - "That the answer needs no further evaluation"
    correct: 2
---
## What it is

A **citation** ties a statement in an answer to the source passage it came from, so a reader can check it. In **retrieval-augmented generation (RAG)**, where a model answers from retrieved text chunks, a citation usually points at a **chunk** (a passage cut from a document) through an **id** such as `handbook#c3` or a location inside a document.

Two kinds of check matter:

- **Membership check:** does the cited id belong to a chunk you really gave the model?
- **Support check:** does that chunk actually say what the claim says?

## Why it matters

A RAG answer is only as trustworthy as its evidence. Without citations, a reader cannot tell a grounded statement from an invented one. With citations they can open the source in seconds, and you can measure how often answers are backed by the retrieved text. Citations are also how auditors, support teams and you yourself debug a wrong answer: was the chunk missing, or did the model ignore it?

## When to use it

Use citations whenever people may act on the answer: policy, legal, medical, financial, internal knowledge bases, research tools. Skip or simplify them for casual chat where no source exists. Citations do not make a model correct; they make mistakes visible and checkable.

## How it works

1. **Give every chunk an id and source info at ingestion**, for example `handbook-2024#p12-c3` plus title, page or URL. LangChain's retrieval examples return each chunk together with its metadata for the same reason: the model and your code can then see where text came from.
2. **Show the ids to the model.** Format each retrieved chunk with its id and ask for citations in a fixed pattern:

```text
[handbook-2024#p12-c3] Refunds are issued within 14 days...
[faq#q7-c1] Gift cards cannot be refunded...

Answer using only the chunks above. After each claim, cite the id in
square brackets, like [faq#q7-c1]. If the chunks do not answer it, say so.
```

3. **Verify in code.** Parse the ids from the answer and compare them with the ids you sent:

```python
cited = set(re.findall(r"\[([^\]]+)\]", answer))
unknown = cited - {c.id for c in retrieved}
if unknown:
    ...  # drop those citations, regenerate, or flag the answer
```

4. **Render** valid ids as links or titles using the stored metadata.

## Types and variants

| Approach | How it works | What you still check |
|---|---|---|
| Prompted ids | You label chunks and ask the model to cite ids in text | Membership and support, entirely in your code |
| Prompted quotes | The model also quotes a short span; you test that the quote appears in the cited chunk | That the quote really supports the claim |
| Provider-native citations | The API returns structured citations pointing into the documents you supplied | That each claim has at least one citation, and that it supports the claim |

Anthropic's citations feature is one provider-native example. You send documents with citations enabled. The API splits plain text and PDFs into sentences, and returns, for each cited claim, a location (character range for plain text, page range for PDFs, content-block range for custom content) plus the cited text. The docs say these are valid pointers into the documents you provided. They also suggest putting each RAG chunk into its own document so individual sentences can be cited, or using custom content documents to control the granularity yourself. Their field-extraction example notes that the API does not guarantee every value has a citation, so check that in code.

## Worked example

You retrieved two chunks:

- `handbook#c3`: "Refunds are issued within 14 days of purchase."
- `faq#c1`: "Gift cards cannot be refunded."

The model answers: "Refunds arrive within 14 days [handbook#c3]. Gift cards cannot be refunded [faq#c1]. Shipping is free over a set amount [shop#c9]." Suppose you also asked the model to return a short supporting quote for each claim (for example as structured output). Parsing gives three ids. Your checks give:

| Cited id | Quote the model gave | Result |
|---|---|---|
| `handbook#c3` | "within 14 days" | ok: id retrieved, quote found in that chunk |
| `faq#c1` | "cannot be refunded" | ok |
| `shop#c9` | "free over" | unknown id: never retrieved, drop or flag it |

A subtler failure: if the model cited `handbook#c3` for the gift-card claim, the id passes the membership check, but the quote "cannot be refunded" is not in that chunk. Only the support check catches it. The lab has you write these three checks.

## Common mistakes

- **Treating "the id exists" as "the claim is supported".** A model can attach a real id to a statement that chunk does not make. Add a support check such as verbatim-quote matching, and for higher stakes a grading step, and measure how often cited chunks truly support claims.
- **Trusting the model's formatting.** Parse defensively and treat missing or malformed citations as a failure.
- **Unstable ids.** If chunk ids change when you re-index, old answers and logs stop resolving. Make ids stable.
- **Citing documents instead of passages.** "See the handbook" is hard to verify; "page 12, paragraph 3" is easy.

## Key takeaways

- A citation links a claim to a specific chunk, so humans and code can verify it.
- Give chunks stable ids and metadata at ingestion, show the ids to the model, and parse the cited ids from the answer.
- Always check that each cited id was really retrieved, and where possible that the cited text supports the claim.
- Provider-native citations return structured pointers, but you still verify coverage and support.
