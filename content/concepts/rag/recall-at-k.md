---
id: recall-at-k
world: rag
title: Recall@k
prerequisites: [vector-databases]
difficulty: intermediate
lab: null
sources:
  - {title: "Wikipedia: Evaluation measures (information retrieval)", url: "https://en.wikipedia.org/wiki/Evaluation_measures_(information_retrieval)"}
  - {title: "Anthropic: Contextual Retrieval (uses 1 minus recall@20)", url: "https://www.anthropic.com/research/contextual-retrieval"}
  - {title: "pgvector README (recall in approximate vs exact search)", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-25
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
---
**Recall@k** answers a simple retrieval question: of all the chunks that *should* be found for a query, what fraction appear in the top *k* results?

```text
recall@k = (relevant chunks in the top k) / (all relevant chunks for the query)
```

(Information-retrieval texts define recall as the fraction of relevant documents that were successfully retrieved; "@k" just restricts the retrieved set to the first *k*.)

## Why it matters

In RAG, the model can only use what you hand it. If the chunk holding the answer is not in the top *k*, no prompt or model can recover it. Recall@k measures that ceiling for the retrieval stage on its own, before generation adds its own errors. Anthropic's Contextual Retrieval post reports results as "1 minus recall@20", the share of relevant documents *missing* from the top 20, which is a handy way to compare retrieval changes.

## Worked example

You have labeled one query: chunks **A, B, C, D** are the relevant ones. The retriever returns, in order: `X, A, Y, C, Z`.

- Top 2 = `X, A`, which contains 1 of 4 relevant chunks, so recall@2 = 1/4 = 0.25.
- Top 5 contains A and C: recall@5 = 2/4 = 0.50.

Average the result over all labeled queries to get one number for your system. For comparison, *precision*@5 here is 2/5 = 0.40, the fraction of the top 5 that is relevant. They answer different questions.

## How to use it

1. Build a small set of real questions, each labeled with the ids of the chunk(s) that answer it.
2. Run the retriever and record the top-*k* ids per query.
3. Compute recall@k for the *k* you actually send to the model (and for a larger candidate *k* if you rerank afterwards).
4. Re-measure whenever you change chunking, embeddings, filters or rewriting.

## Common mistakes

- **Chasing recall by raising k.** Recall@k never decreases as *k* grows, but a longer context costs tokens and can distract the model. Pair it with precision or the end-to-end answer quality.
- **Expecting order to matter.** Recall@k ignores where inside the top *k* a hit lands. Ranking-sensitive metrics such as MRR and nDCG cover that.
- **Confusing two meanings.** Vector-index docs also say "recall" for how many of the *true* nearest neighbours an approximate index finds. That is different from recall against human relevance labels.
