---
id: hybrid-search
world: rag
title: Hybrid Search
prerequisites: [bm25-keyword-search, vector-databases]
difficulty: intermediate
lab: hybrid-retrieval-lab
sources:
  - {title: "Elasticsearch docs: Reciprocal rank fusion", url: "https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion"}
  - {title: "Cormack, Clarke, Buettcher: Reciprocal rank fusion outperforms Condorcet and individual rank learning methods (SIGIR 2009)", url: "https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf"}
  - {title: "Qdrant docs: Overview (hybrid retrieval)", url: "https://qdrant.tech/documentation/overview/"}
  - {title: "pgvector README (Hybrid Search section)", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-25
questions:
  - id: q-hybrid-search-1
    type: multiple_choice
    prompt: "Why combine keyword search with vector search instead of choosing one?"
    options:
      - "They fail on different queries: vectors can miss exact identifiers, keywords miss synonyms"
      - "Keyword search is always faster, so it replaces vectors"
      - "Vector search cannot return more than one result"
      - "Hybrid search removes the need for chunking"
    correct: 0
  - id: q-hybrid-search-2
    type: fill_blank
    prompt: "In reciprocal rank fusion, a larger constant k gives lower-ranked documents ___ influence on the final order."
    accepted: [more, greater, higher, larger, bigger, stronger, increased, "more influence", "greater influence"]
  - id: q-hybrid-search-3
    type: multiple_choice
    prompt: "A chunk is rank 2 in the vector results but does not appear in the keyword results at all. With reciprocal rank fusion, what does it score?"
    options:
      - "Zero, because it must appear in both lists"
      - "1 / (k + 2) only"
      - "1 / (k + 2) plus 1 / (k + 1)"
      - "Its raw cosine similarity"
    correct: 1
---
**Hybrid search** runs two kinds of retrieval for the same question, usually keyword search (BM25) and vector search, and merges the results into one ranked list.

## Why it matters

Each method has a blind spot. Vector search captures meaning but can miss specific terms or unique identifiers. Keyword search catches exact words but cannot connect synonyms. Qdrant's documentation describes lexical search as the remedy for dense vectors missing precise terms and supports combining the two. Merging gives you the strengths of both.

## The merging problem

A BM25 score and a cosine similarity sit on unrelated scales, so you cannot simply add them. You can rescale and weight them, but the weights need tuning. **Reciprocal rank fusion (RRF)** avoids this by ignoring scores and using only each result's **rank** (1 for first, 2 for second, and so on) in each list:

```text
score(d) = sum over result lists of 1 / (k + rank of d in that list)
```

A document earns a term only from lists that contain it. Elasticsearch's documentation describes RRF as needing no tuning and uses a default `rank_constant` (k) of 60; a higher k lets lower-ranked documents matter more. The original paper reports that, in its TREC and LETOR experiments, RRF consistently outperformed the individual systems it combined.

## A worked example (k = 60)

| Chunk | Keyword rank | Vector rank | Score |
|---|---|---|---|
| A | 1 | 3 | 1/61 + 1/63 = 0.0323 |
| B | 2 | 1 | 1/62 + 1/61 = 0.0325 |
| C | not listed | 2 | 1/62 = 0.0161 |

Final order: B, A, C. B wins because it is near the top of both lists, even though A was first in one.

## Doing it in practice

Many engines have a built-in hybrid query (Elasticsearch's RRF retriever, for example). In PostgreSQL, pgvector's documentation suggests pairing it with full-text search and fusing the two result sets with RRF or a cross-encoder. Fetch more candidates from each retriever than you finally need, fuse, then optionally rerank the fused list (the next lesson).

## A common mistake

Assuming hybrid is always better without checking. Compare keyword-only, vector-only and hybrid on your own test questions; the gain depends on how much of your traffic involves exact terms.
