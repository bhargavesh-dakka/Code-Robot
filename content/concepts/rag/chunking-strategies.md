---
id: chunking-strategies
world: rag
title: Chunking Strategies
prerequisites: [document-parsing]
difficulty: beginner
lab: chunking-pipeline-lab
sources:
  - {title: "LangChain docs: Chunk documents for retrieval", url: "https://docs.langchain.com/oss/python/langchain/chunking.md"}
  - {title: "Unstructured docs: Chunking", url: "https://unstructured.readthedocs.io/en/latest/core/chunking.html"}
last_verified: 2026-12-25
questions:
  - id: q-chunking-strategies-1
    type: multiple_choice
    prompt: "Retrieval keeps returning very long chunks where only one sentence is relevant and the rest is off-topic. What is the most direct adjustment to try?"
    options:
      - "Make the chunks smaller"
      - "Make the chunks larger"
      - "Remove all overlap and also all metadata"
      - "Embed each chunk twice"
    correct: 0
  - id: q-chunking-strategies-2
    type: fill_blank
    prompt: "Repeating a little text from the end of one chunk at the start of the next is called chunk ___."
    accepted: [overlap, overlapping]
  - id: q-chunking-strategies-3
    type: match_pairs
    prompt: "Match each kind of source to a sensible splitting approach."
    pairs:
      - ["Prose with no clear structure", "Recursive splitting on paragraphs, then sentences, then words"]
      - ["Markdown with headings", "Split on headers and keep them as metadata"]
      - ["Source code", "Split along functions and classes"]
      - ["A strict embedding-model input limit", "Size chunks by tokens"]
  - id: q-chunking-strategies-4
    type: multiple_choice
    prompt: "How should you decide the final chunk size and overlap for your own documents?"
    options:
      - "Use the value from a blog post; chunk size is universal"
      - "Always use the largest size the embedding model accepts"
      - "Try several settings and compare retrieval quality on a fixed set of questions"
      - "Pick whatever makes the fewest chunks"
    correct: 2
---
**Chunking** splits parsed documents into smaller pieces, called **chunks**, before they are embedded and indexed. A retriever can only return whole chunks, so chunk boundaries decide what the model can be shown.

## Why it matters

A chunk that mixes several topics gets a blurry embedding that matches nothing well. A chunk that cuts one idea in half hides the context the model needs. Chunking is one of the biggest influences on RAG quality, and there is no universal best setting.

## The size trade-off

- **Small chunks** give focused embeddings and precise matches, but may lack the surrounding context needed to answer.
- **Large chunks** carry more context, but blur several topics together and spend more of the prompt on each retrieved piece.

**Overlap** repeats a slice of the previous chunk at the start of the next, so an idea that straddles a boundary still appears whole in at least one chunk. LangChain's guide suggests 10-20% of the chunk size as a starting point.

## Common strategies

- **Recursive splitting:** try to break at paragraphs first, then sentences, then words, so related text stays together. A good default for plain prose.
- **Structure-aware splitting:** for Markdown, HTML, JSON or code, split along headings, tags or functions. Headings can be kept as metadata.
- **Token-based sizing:** measure chunks in tokens when the embedding model has an input limit or cost matters. Token counts differ between tokenizers.
- **Semantic chunking:** start a new chunk where the topic shifts, detected by comparing embeddings of neighbouring sentences. It costs more, and LangChain labels its implementation experimental.

Element-based tools take a different route: Unstructured chunks by combining whole parsed elements up to a maximum size, and only splits inside an element when that single element is too big. Its overlap setting (0 by default) applies only to those splits, unless you also turn on `overlap_all`.

## A small example

```text
chunk_size = 200 characters, overlap = 40
chunk 1: characters   0-199
chunk 2: characters 160-359   (starts 40 characters early)
```

Real splitters prefer natural boundaries, so actual sizes vary around the target.

## A common mistake

Tuning by feel. Change one setting at a time, re-index, and compare retrieval quality on a fixed set of test questions. Also store each chunk's source and position as metadata so that you can filter and cite later.
