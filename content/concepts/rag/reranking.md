---
id: reranking
world: rag
title: Reranking
prerequisites: [hybrid-search]
difficulty: intermediate
lab: null
sources:
  - {title: "Sentence Transformers docs: Retrieve & Re-Rank", url: "https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html"}
  - {title: "Sentence Transformers docs: Cross-Encoders", url: "https://sbert.net/examples/cross_encoder/applications/README.html"}
  - {title: "pgvector README (re-ranking, hybrid search)", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-25
questions:
  - id: q-reranking-1
    type: ordering
    prompt: "Put the retrieve-then-rerank pipeline in order."
    items:
      - "A fast retriever returns a large candidate list"
      - "A cross-encoder scores each (query, candidate) pair"
      - "Candidates are sorted by the new scores"
      - "Only the top few go into the prompt"
  - id: q-reranking-2
    type: multiple_choice
    prompt: "Why not run a cross-encoder over your entire million-chunk corpus for every query?"
    options:
      - "It cannot read text"
      - "It scores each query-document pair separately, which is too slow at that scale"
      - "It only works on images"
      - "It would delete the vector index"
    correct: 1
  - id: q-reranking-3
    type: fill_blank
    prompt: "A cross-encoder reads the query and one candidate passage together and outputs a single relevance ___."
    accepted: [score, scores]
  - id: q-reranking-4
    type: multiple_choice
    prompt: "The best chunk is not among the 100 candidates your retriever returned. What will the reranker do?"
    options:
      - "Find it anyway, since it sees the whole index"
      - "Rank the candidates it was given; it cannot add a chunk that was not retrieved"
      - "Rewrite the query automatically"
      - "Re-embed the whole corpus"
    correct: 1
---
**Reranking** is a second pass over retrieved candidates. A fast first-stage retriever (vector, keyword or hybrid) returns a broad list, then a slower and more accurate model reorders it so the best chunks come first.

## Why it matters

First-stage retrieval has to be cheap, because it searches the whole collection. That speed costs accuracy: some returned candidates are only loosely relevant, and the best one may sit at position 12. Since a prompt has room for only a few chunks, ordering matters. Reranking improves the top of the list without making the whole search slow.

## Bi-encoders and cross-encoders

The embedding models used for first-stage search are **bi-encoders**: they embed the query and each document *independently*, so document vectors can be computed in advance and indexed.

A **cross-encoder** passes the query and one candidate through the model *together* and outputs a single relevance score. Because it looks at both at once, it is generally more accurate, according to Sentence Transformers' documentation. The cost is that it produces no reusable embeddings: every (query, candidate) pair must be scored at query time, which is too slow for a large collection. So the standard recipe is **retrieve and re-rank**:

```python
candidates = retriever.search(query, top_k=100)            # fast, broad
scores = cross_encoder.predict([(query, c.text) for c in candidates])
ranked = sorted(zip(scores, candidates), reverse=True)     # best first
prompt_chunks = [c for _, c in ranked[:5]]                 # keep a few
```

The documentation's example retrieves about 100 candidates and reranks those. pgvector's README also lists a cross-encoder as one way to combine hybrid results.

## Trade-offs

- **Latency and cost:** every query adds model calls proportional to the number of candidates. Choose the candidate count by measuring.
- **Recall ceiling:** a reranker only reorders what it receives. If the right chunk was not retrieved, it cannot appear. Improve first-stage recall (chunking, hybrid search) before expecting reranking to fix it.
- **Model fit:** test any reranker on your own questions before trusting it.

## A common mistake

Reranking and then passing all candidates to the model anyway. The benefit comes from cutting the list to the few best chunks, which also saves prompt tokens.
