---
id: recall-at-k
world: rag
title: Recall@k
prerequisites: [vector-databases]
difficulty: intermediate
lab: recall-at-k-lab
sources:
  - {title: "Wikipedia: Evaluation measures (information retrieval)", url: "https://en.wikipedia.org/wiki/Evaluation_measures_(information_retrieval)"}
  - {title: "Anthropic: Contextual Retrieval (reports 1 minus recall@20)", url: "https://www.anthropic.com/research/contextual-retrieval"}
  - {title: "pgvector README (exact versus approximate search and recall)", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-27
questions:
  - id: q-recall-at-k-1
    type: multiple_choice
    prompt: "A query has 5 relevant chunks in your labeled set. The retriever's top 4 results contain 2 of them (at ranks 1 and 3). What is recall@4?"
    options:
      - "0.2"
      - "0.4"
      - "0.5"
      - "0.8"
    correct: 1
  - id: q-recall-at-k-2
    type: fill_blank
    prompt: "Recall@k divides the number of relevant chunks found in the top k by the total number of ___ chunks for that query."
    accepted: ["relevant", "labeled relevant", "known relevant"]
  - id: q-recall-at-k-3
    type: multiple_choice
    prompt: "For one fixed ranked list of results, which statement about recall@k is true?"
    options:
      - "It drops when a relevant chunk moves from rank 1 to rank 5 inside the top 5"
      - "It equals the fraction of the top k that is relevant"
      - "Raising k can never make it go down"
      - "It can be computed without knowing which chunks are relevant"
    correct: 2
  - id: q-recall-at-k-4
    type: match_pairs
    prompt: "Match each measure to what it computes."
    pairs:
      - ["Recall@k", "Relevant chunks in the top k divided by all relevant chunks"]
      - ["Precision@k", "Relevant chunks in the top k divided by the number of results in the top k"]
      - ["Recall of an approximate index", "Share of the true nearest neighbours that the index returns"]
---
## What it is

**Recall@k** answers a retrieval question: of all the chunks that *should* be found for a query, what fraction appear in the first *k* results?

```text
recall@k = (relevant chunks in the top k) / (all relevant chunks for the query)
```

Key terms:

- A **relevant** chunk is one a human has labeled as answering the query. You need such labels to compute recall.
- The **top k** is the first *k* items of the ranked result list, best first.
- **Precision@k** is the sibling measure: relevant chunks in the top *k*, divided by the number of results in the top *k*.

Information-retrieval texts define recall as the fraction of relevant documents that were successfully retrieved; "@k" restricts "retrieved" to the first *k*.

## Why it matters

In RAG, the model can only use what you hand it. If the chunk holding the answer is not in the top *k* that goes into the prompt, no prompt or model can recover it. Recall@k measures that ceiling for the retrieval stage alone, before generation adds its own errors.

Anthropic's Contextual Retrieval post reports its results as "1 minus recall@20", which is the share of relevant chunks missing from the top 20. That framing is handy: a lower miss rate is better, and the numbers are easy to compare between retrieval changes.

## When to use it

- Comparing retrieval setups: chunk sizes, embedding models, hybrid versus vector-only, filters, query rewriting, reranking.
- Choosing *k*, the number of chunks you send to the model.
- Catching regressions whenever you change the pipeline.

Skip it for a quick demo with no labeled questions. Without labels, you cannot compute it. Recall alone is also not enough: Wikipedia notes it is trivial to reach 100% recall by returning every document, so pair it with precision or end-to-end answer quality.

## How it works

1. **Build a labeled set.** Write real questions and, for each, list the ids of the chunk(s) that answer it.
2. **Run the retriever** and record the ranked ids per query.
3. **Compute recall@k per query** for the *k* you actually send to the model (and a larger *k* if you rerank afterwards).
4. **Average** across queries to get one number for the system.
5. **Re-measure** whenever something changes.

Some conventions to settle in advance: count each relevant id once even if it appears twice in the list, and decide what a query with no relevant labels should score, or leave it out of the average.

## Types and variants

| Measure | Question it answers | Sensitive to order inside the top k? |
|---|---|---|
| Recall@k | How much of what we needed did we get? | No |
| Precision@k | How much of what we got was useful? | No |
| MRR, nDCG | How high up did the useful items appear? | Yes (covered in a later lesson) |
| Recall of an approximate index | How many of the *true* nearest neighbours did the index find? | No |

The last row is a different use of the word. Vector-index docs such as pgvector's say exact search has perfect recall, and approximate indexes trade some recall for speed. That recall compares an index to exact search, not to human relevance labels. Both matter, but they are separate measurements.

## Worked example

One labeled query. The relevant chunks are **A, B, C, D**. The retriever returns, in order: `X, A, Y, C, Z`.

| k | Top k | Relevant found | Recall@k | Precision@k |
|---|---|---|---|---|
| 1 | X | 0 | 0/4 = 0.00 | 0/1 = 0.00 |
| 2 | X, A | 1 | 1/4 = 0.25 | 1/2 = 0.50 |
| 3 | X, A, Y | 1 | 1/4 = 0.25 | 1/3 ≈ 0.33 |
| 4 | X, A, Y, C | 2 | 2/4 = 0.50 | 2/4 = 0.50 |
| 5 | X, A, Y, C, Z | 2 | 2/4 = 0.50 | 2/5 = 0.40 |

Recall never fell as *k* grew; precision did. Neither number cares that A was ahead of C.

Now add a second query whose relevant chunks are A and B, and whose results start `B, A`. Its recall@2 is 2/2 = 1.0. The first query's recall@2 is 0.25, so the system's mean recall@2 over these two queries is (0.25 + 1.0) / 2 = 0.625. Two queries are only a demo; use enough real questions to make the average meaningful.

## Common mistakes

- **Chasing recall by raising k.** Recall@k never decreases as *k* grows, but a longer context costs tokens and can distract the model. Watch precision or answer quality too.
- **Expecting order to matter.** Recall@k ignores where inside the top *k* a hit lands. Use MRR or nDCG for that.
- **Confusing the two meanings of "recall".** Index recall (against exact search) and retrieval recall (against human labels) are different.
- **Labeling too little.** If only one of several valid chunks is labeled, a correct retrieval of another one counts as a miss. Label all chunks that truly answer the question.
- **Mixing up the cutoffs.** Measure at the *k* you really use, not at an easier one.

## Key takeaways

- Recall@k is relevant chunks in the top *k* divided by all relevant chunks for the query.
- It tells you whether the evidence even reached the model, so it caps retrieval quality.
- It needs labeled questions, ignores order inside the top *k*, and never falls as *k* grows.
- Pair it with precision or answer quality, and do not confuse it with an index's recall against exact search.
