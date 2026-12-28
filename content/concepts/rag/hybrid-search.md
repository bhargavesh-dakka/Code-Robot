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
  - {title: "Sentence Transformers docs: Retrieve & Re-Rank", url: "https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html"}
last_verified: 2026-12-28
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
  - id: q-hybrid-search-4
    type: multiple_choice
    prompt: "With k = 60, chunk X is rank 1 in one result list and absent from the other. Chunk Y is rank 3 in both lists. Which scores higher under reciprocal rank fusion?"
    options:
      - "X, because rank 1 is the best possible rank"
      - "Y, because 2/63 is larger than 1/61"
      - "They tie"
      - "Neither is returned"
    correct: 1
---
## What it is

**Hybrid search** runs two kinds of retrieval for the same question and merges the results into one ranked list. The usual pair is **keyword search** (also called lexical search, typically BM25, which scores exact word matches) and **vector search** (also called dense or semantic search, which compares embeddings, the lists of numbers that represent meaning).

Qdrant's documentation states the motivation: dense vectors excel at capturing context, but can miss specific technical terms or unique identifiers, so it adds lexical search to bridge the gap.

## Why it matters

Each method has a blind spot:

- Vector search finds paraphrases and synonyms but can miss an exact error code or product name.
- Keyword search nails exact terms but cannot connect "car" and "automobile".

If your users ask both kinds of questions, either method alone fails on a share of them. Merging the two lists lets a chunk that either method finds appear in the final results.

## When to use it

- Your content has identifiers, names, codes or jargon *and* people also ask in natural language.
- You cannot predict which kind of question will come next.
- You are building the first stage of a retrieve-then-rerank pipeline and want good recall (not missing relevant chunks).

You can skip it when your queries are all one kind, or when a measurement on your own test questions shows no gain from the second retriever.

## How it works

1. **Retrieve** a ranked list from each retriever. Fetch more candidates than you finally need.
2. **Fuse** the lists into one.
3. **Optionally rerank** the fused candidates with a more precise but slower model (the next lesson). The Sentence Transformers docs describe this pattern: a fast retriever fetches maybe 100 candidates, and a cross-encoder then rescores them.

The hard part is step 2. A BM25 score and a cosine similarity are on unrelated scales, so you cannot simply add them. You could rescale and weight them, but the weights need tuning. **Reciprocal rank fusion (RRF)** avoids this by ignoring scores and using only each result's **rank**: 1 for first, 2 for second, and so on. Elasticsearch documents the formula:

```text
score(d) = sum over result lists that contain d of  1 / (k + rank of d in that list)
```

- A document earns a term only from the lists it appears in.
- `k` is a constant (Elasticsearch calls it `rank_constant`). It must be at least 1 and defaults to 60. A higher `k` means lower-ranked documents have more influence on the final order. Do not confuse it with the "top k" of a search.
- Every list carries equal weight, and Elasticsearch needs at least two lists.
- Elasticsearch also has a `rank_window_size`, the size of each result list; documents outside a list's window earn nothing from it.

The original paper (which fused many classic retrieval systems, not BM25 plus embeddings) reports that RRF beat Condorcet Fuse in all its TREC comparisons, beat CombMNZ in most but not all of them, and usually beat the best single system it combined. It found `k = 60` near-optimal in its pilot experiments but also that the choice was not critical.

## Types and variants

| Approach | How it merges | Trade-off |
|---|---|---|
| Reciprocal rank fusion | Sums `1 / (k + rank)` per list | No score scaling or weights to tune; ignores how large the original scores were |
| Weighted score combination | Normalises scores, then adds them with weights | Uses score information, but needs normalising and tuning |
| Engine-native hybrid | A built-in query (Elasticsearch's RRF retriever, Qdrant's hybrid queries) | Less code, tied to one engine |
| Fuse in SQL | Postgres full-text search plus pgvector; the pgvector README suggests RRF or a cross-encoder to combine results | Everything stays in one database |

Elasticsearch notes that RRF removes the need to work out weights for a linear combination, and that it can fuse relevance signals that are not related to each other.

## Worked example

Two lists, `k = 60`. Keyword search returns A then B. Vector search returns B, C, then A.

| Chunk | Keyword rank | Vector rank | Score |
|---|---|---|---|
| A | 1 | 3 | 1/61 + 1/63 = 0.0323 |
| B | 2 | 1 | 1/62 + 1/61 = 0.0325 |
| C | not listed | 2 | 1/62 = 0.0161 |

Final order: B, A, C. B wins because it is near the top of both lists, although A was first in one.

**Effect of k.** Compare rank 1 with rank 3. With `k = 1` the terms are 1/2 and 1/4, so rank 1 is worth twice rank 3. With `k = 60` they are 1/61 and 1/63, a ratio of only 1.03: the ranks barely differ, so agreement between lists decides more than position inside one list.

**Checking against Elasticsearch's example.** Its documentation fuses a BM25 list (ids 4, 3, 2, 1) and a kNN list (ids 3, 2, 1, 5) with `rank_constant = 1`. Document 3 is rank 2 and rank 1: 1/3 + 1/2 = 0.8333. Document 2: 1/4 + 1/3 = 0.5833. Document 4 appears only in the BM25 list at rank 1: 1/2 = 0.5. The top three are 3, 2, 4, as the documentation shows.

## Common mistakes

- **Assuming hybrid is always better.** Compare keyword-only, vector-only and hybrid on your own test questions. The gain depends on how much of your traffic involves exact terms.
- **Fusing too few candidates.** A relevant chunk ranked 60th by one retriever may never enter a window of 10. Fetch a generous number from each side, fuse, then cut.
- **Mixing up chunk identities.** Fusion matches results by id, so both retrievers must index the same chunks under the same ids.
- **Adding raw scores.** A BM25 score and a cosine similarity are not comparable. Fuse ranks, or normalise first.
- **Expecting ranks to preserve confidence.** RRF discards score gaps: a clear winner and a narrow one look the same. If that matters, a reranker or a weighted combination may help.

## Key takeaways

- Hybrid search merges keyword and vector results because they fail on different queries.
- RRF adds `1 / (k + rank)` for every list a chunk appears in; chunks that rank well in several lists rise to the top.
- `k` (60 by default in Elasticsearch) controls how much lower-ranked results matter: bigger means more.
- Fetch extra candidates, fuse, then optionally rerank, and always measure against single-retriever baselines.
