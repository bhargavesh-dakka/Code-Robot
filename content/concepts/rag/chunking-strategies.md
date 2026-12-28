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
last_verified: 2026-12-28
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
## What it is

**Chunking** is the step that cuts parsed documents into smaller pieces, called **chunks**, before they are embedded and indexed. In a retrieval-augmented generation (RAG) system, a **retriever** looks up the pieces of your own documents that are relevant to a question and hands them to a language model. The retriever can only return whole chunks, so chunk boundaries decide what the model can be shown.

Two settings appear in almost every splitter:

- **Chunk size**: the target (or maximum) length of a chunk, measured in characters, words or tokens. A **token** is the unit a language model reads; see the tokenization lesson.
- **Overlap**: how much text is repeated between neighbouring chunks.

## Why it matters

LangChain's chunking guide sums up the two ways it goes wrong. A chunk that mixes several topics gets a blurry embedding (the list of numbers that represents its meaning), so it matches no single question well. A chunk that splits one idea across two pieces hides context from the model. The same guide calls chunking one of the largest factors in RAG quality, and one of the least obvious to tune.

Because you cannot fix a bad cut later without re-embedding everything, chunking is worth getting reasonable early.

## When to use it

Chunk whenever your documents are longer than the passage you want a retriever to return, which is nearly always. Skip or relax it when:

- each source item is already short and self-contained, such as a FAQ entry or a product description;
- you only ever search inside one small document, where you could pass the whole thing to the model.

Rechunk when you change embedding model, add a new document type, or see retrieval returning fragments that cannot answer the question.

## How it works

A basic splitter works like a sliding window:

1. Take the parsed text.
2. Cut out a window of up to `size` units.
3. Move the window forward by `size - overlap` units, so the next chunk starts a little before the previous one ended.
4. Stop when a window reaches the end of the text.
5. Store each chunk with its source and position as **metadata**, plus the original text next to its vector.

Real splitters add one improvement: they prefer to cut at natural boundaries. LangChain's recommended default for plain text splits on a descending list of separators (paragraphs, then sentences, then words), which keeps related text together whenever it fits in the target size.

**Size trade-off.** Small chunks give focused embeddings and precise matches, but one chunk may lack the context needed to answer. Large chunks carry more context, but they blur topics together and spend more of the prompt on each result. LangChain gives a starting point of 10% to 20% of the chunk size for overlap and stresses that there is no universal best value.

| If retrieval... | Try... |
|---|---|
| returns fragments that lack context to answer | a larger size or more overlap |
| returns long chunks padded with irrelevant text | a smaller size |
| cuts related ideas across two chunks | more overlap, or splitting on structure |

## Types and variants

| Approach | How it decides where to cut | Good for |
|---|---|---|
| Fixed window | Every N units, with overlap | Simple baselines |
| Recursive | Paragraphs, then sentences, then words | Plain prose (a common default) |
| Structure-aware | Headings, tags, functions or classes; headings kept as metadata | Markdown, HTML, JSON, source code |
| Token-based sizing | Same rules, but length is counted in tokens | Strict embedding-model input limits or cost control |
| Semantic | A new chunk starts where the topic shifts, found by comparing embeddings of neighbouring sentences | Prose without structure, when it is worth the extra cost |
| Element-based | Whole parsed elements are combined up to a maximum size | Output of document parsers |
| Small-to-big | Embed small chunks, return the larger passage around the match | Matches that need surrounding context |

Notes from the sources:

- Token counts differ between tokenizers, so a token-sized chunk is only approximate for a different model.
- LangChain labels its semantic chunker as living in an experimental package and prefers recursive or structure-aware splitting for new work. It also costs more, because the document is embedded while being split.
- Unstructured chunks parsed *elements*: it combines consecutive elements as full as possible without exceeding a hard maximum, and only text-splits a single element that is too big alone. Its `overlap` (0 by default) applies only to those splits unless you also set `overlap_all`, which the docs warn can "pollute" otherwise clean chunks. Its `by_title` strategy never mixes text from two sections in one chunk.

## Worked example

Take a toy document of 10 words, `w1` to `w10`, with a chunk size of 4 words and an overlap of 1 word. The window moves forward by 4 - 1 = 3 words each time:

```text
chunk 1: w1 w2 w3 w4
chunk 2: w4 w5 w6 w7     (w4 repeated)
chunk 3: w7 w8 w9 w10    (w7 repeated; the window reaches the end, so we stop)
```

Join the chunks again, dropping the first word of every chunk after the first, and you get `w1 ... w10` back. Nothing was lost.

The same arithmetic at character level, with the idealised settings size 200 and overlap 40 on a 1,000-character document: the window moves forward 160 characters, so chunks start at 0, 160, 320, 480, 640 and 800. That is 6 chunks, and the last one covers characters 800 to 999. You store 6 x 200 = 1,200 characters to represent 1,000, so overlap here costs 20% extra storage and embedding work. Real splitters cut near paragraph or sentence boundaries, so actual sizes vary around the target.

Each stored record keeps the chunk text, its source and its position:

```text
id: handbook.pdf#1   source: handbook.pdf   start: 3   text: "w4 w5 w6 w7"
```

## Common mistakes

- **Tuning by feel.** Change one setting at a time, re-index, and compare retrieval on a fixed set of test questions. LangChain recommends exactly this evaluate-and-compare loop.
- **One setting for every document type.** Prose, Markdown, tables and code have different natural boundaries.
- **An overlap that is not smaller than the chunk size.** The window would never move forward (overlap equal to size) or would move backwards. Guard against it in your own code.
- **Overlap as a cure-all.** It repeats text, so it adds cost and can return near-duplicate chunks. Use it to protect boundaries, not to fix a chunk size that is too small.
- **Forgetting metadata.** Without source and position you cannot filter by document, show the user where an answer came from, or rebuild the order of chunks later.

## Key takeaways

- Chunking decides what a retriever can return, so it strongly shapes RAG quality.
- Size trades precision (small) against context (large); overlap protects ideas that straddle a boundary.
- Match the method to the source: recursive for prose, structure-aware for Markdown and code, token sizing for model limits.
- Store source and position metadata with every chunk.
- There is no universal setting: measure retrieval on your own questions.
