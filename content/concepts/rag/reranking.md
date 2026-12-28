---
id: reranking
world: rag
title: Reranking
prerequisites: [hybrid-search]
difficulty: intermediate
lab: reranking-lab
sources:
  - {title: "Sentence Transformers docs: Retrieve & Re-Rank", url: "https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html"}
  - {title: "Sentence Transformers docs: Cross-Encoders", url: "https://sbert.net/examples/cross_encoder/applications/README.html"}
  - {title: "LangChain docs: Improve retrieval quality (rerank retrieved documents)", url: "https://docs.langchain.com/oss/python/langchain/retrieval-optimization.md"}
  - {title: "Anthropic: Contextual Retrieval (reranking section)", url: "https://www.anthropic.com/research/contextual-retrieval"}
  - {title: "pgvector README (hybrid search, re-ranking)", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-28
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
      - "Rewrite the query automatically"
      - "Re-embed the whole corpus"
      - "Rank the candidates it was given; it cannot add a chunk that was not retrieved"
    correct: 3
---
## What it is

**Reranking** is a second pass over search results. A fast **first-stage retriever** (vector search, keyword search or both) searches the whole collection and returns a broad list of **candidates**. A **reranker** then re-scores just those candidates, more carefully, and reorders them so the best chunks come first.

Key terms:

- **Retriever:** the component that finds candidate chunks quickly.
- **Relevance score:** a number saying how well one chunk answers one query.
- **Top-n:** the few best chunks you keep after reranking.

## Why it matters

A first-stage retriever must be fast because it searches the whole collection, so its ordering is rough. A chunk that truly answers the question may sit at position 12, while a loosely related one sits at position 2. A prompt has room for only a few chunks, and extra irrelevant text costs tokens and can distract the model.

Anthropic's contextual-retrieval write-up describes the benefit directly: reranking passes only the most relevant chunks to the model, which improves answers and reduces the cost and latency of generation. LangChain's guide says reranking usually produces the largest single quality gain, and that in most RAG applications the gain is worth the extra latency; test that on your own data.

## When to use it

Reach for reranking when:

- the right chunk is usually in your top 20 to 100 but often not in your top 3 to 5;
- your prompt budget only fits a handful of chunks;
- you already use hybrid search and the results are relevant but poorly ordered.

You can skip it when the collection is tiny, when the first-stage order is already good enough on your own test questions, or when the extra latency is not acceptable. Measure first.

## How it works

1. **Retrieve a broad list.** Ask the first stage for many more candidates than you will use. The Sentence Transformers docs give about 100 as an example, and Anthropic's experiment started from 150.
2. **Score each pair.** The reranker takes the query and one candidate and returns one relevance score.
3. **Sort.** Order candidates by score, highest first. Decide in advance what happens on ties, for example keep the retriever's order.
4. **Cut.** Keep only the top few for the prompt.

```python
candidates = retriever.search(query, top_k=100)             # fast, broad
scores = reranker.score([(query, c.text) for c in candidates])
ranked = sorted(zip(scores, candidates), key=lambda p: p[0], reverse=True)
prompt_chunks = [c for _, c in ranked[:5]]                  # keep a few
```

The first stage uses a **bi-encoder**: it embeds the query and each document separately, so document vectors are computed once and indexed. A **cross-encoder** instead passes the query and a candidate through the model together, which lets it compare them through attention across both texts. Sentence Transformers' documentation says this gives better accuracy, but a cross-encoder produces no reusable embeddings, so it is impractical over a large collection. Hence the two-stage design.

## Types and variants

| Reranker | What it is | Trade-off |
|---|---|---|
| Cross-encoder you host | A model that scores (query, passage) pairs, run locally | No per-call fee, but you run and scale it |
| Hosted rerank API | A provider scores your candidates over an API (LangChain's examples include Cohere and Voyage AI) | Simple to adopt; adds a network call per search |
| Re-score with fuller vectors | Search a compact or partial index first, then reorder the shortlist with the original vectors (pgvector's README shows this for binary quantization) | Needs no extra model, but it only recovers accuracy lost to compression |

Whichever you choose, the contract is the same: candidates in, a better order out.

## Worked example

Toy data, with a **word-overlap scorer** standing in for a real model. The query is `refund window days`, and the score is how many distinct query words appear in the chunk.

| Retriever order | Chunk text | Score |
|---|---|---|
| 1 | c1: Shipping takes five days | 1 |
| 2 | c2: Refund window is 30 days | 3 |
| 3 | c3: Refund requests need a receipt | 1 |
| 4 | c4: Our office dog is called Rex | 0 |

Sorted by score, keeping the top 2, gives `c2, c1`. `c1` and `c3` tie at 1, so `c1` wins because the retriever ranked it first.

The sample list also shows a limit. If the chunk that answers the question were not among these four, no scoring could bring it back. A reranker only reorders what it receives, so first-stage recall sets the ceiling. A real cross-encoder would also score meaning, not just shared words.

## Common mistakes

- **Reranking and then sending everything anyway.** The gain comes from cutting the list to the few best chunks.
- **Expecting it to fix missing chunks.** Improve chunking, filters and hybrid search first, and check recall@k on the candidate list.
- **Ignoring cost.** Every query adds scoring work that grows with the number of candidates. LangChain notes that hosted rerankers add an API call per retrieval. Choose the candidate count by measuring.
- **Trusting a reranker blindly.** Test it on your own labeled questions; a model that works on one domain may not on yours.

## Key takeaways

- Reranking is a slow, accurate second pass over a short candidate list from a fast first stage.
- A cross-encoder reads query and passage together; it is more accurate than a bi-encoder but too slow for a whole collection.
- It can only reorder what the retriever returned, so first-stage recall caps the result.
- Keep only the top few after reranking, and measure the latency and quality change on your own data.
