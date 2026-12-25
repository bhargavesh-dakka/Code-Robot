---
id: mrr-and-ndcg
world: rag
title: MRR and nDCG
prerequisites: [recall-at-k]
difficulty: advanced
lab: null
sources:
  - {title: "Wikipedia: Mean reciprocal rank", url: "https://en.wikipedia.org/wiki/Mean_reciprocal_rank"}
  - {title: "Wikipedia: Discounted cumulative gain", url: "https://en.wikipedia.org/wiki/Discounted_cumulative_gain"}
  - {title: "Wikipedia: Evaluation measures (information retrieval)", url: "https://en.wikipedia.org/wiki/Evaluation_measures_(information_retrieval)"}
last_verified: 2026-12-25
questions:
  - id: q-mrr-and-ndcg-1
    type: multiple_choice
    prompt: "Three test queries: the first relevant chunk is at rank 1 for the first query, at rank 2 for the second, and missing from the results for the third (reciprocal rank 0). What is the MRR?"
    options:
      - "0.33"
      - "0.50"
      - "0.75"
      - "1.50"
    correct: 1
  - id: q-mrr-and-ndcg-2
    type: multiple_choice
    prompt: "Relevance is binary and exactly one chunk is relevant. It appears at rank 3. Using DCG = sum of rel_i / log2(i+1), where log2(4) = 2, what is nDCG@5?"
    options:
      - "0.33"
      - "0.25"
      - "1.00"
      - "0.50"
    correct: 3
  - id: q-mrr-and-ndcg-3
    type: multiple_choice
    prompt: "Which metric can reward a ranking for placing a highly relevant chunk above a somewhat relevant one?"
    options:
      - "nDCG, which uses graded relevance and position discounts"
      - "Recall@k, because it counts hits in the top k"
      - "MRR, because it averages over queries"
      - "None; all three ignore order"
    correct: 0
  - id: q-mrr-and-ndcg-4
    type: fill_blank
    prompt: "nDCG is the DCG of your ranking divided by the ___ DCG, the score of the best possible ordering of the judged results."
    accepted: ["ideal", "idcg", "ideal dcg", "maximum", "best possible", "perfect"]
---
Recall@k tells you *whether* the relevant chunks made it into the top *k*, but not *where*. In RAG, position matters: rerankers set the order, and many systems pass only the top few chunks to the model. Two metrics add rank-sensitivity.

## MRR: how soon is the first good result?

The **reciprocal rank** of a query is 1 divided by the rank of the *first* relevant result: 1, 1/2, 1/3, and so on, or 0 if nothing relevant is returned. **Mean reciprocal rank (MRR)** averages it over queries.

Example: first relevant chunk at ranks 2, 1 and 4 for three queries gives (1/2 + 1 + 1/4) / 3 = 1.75 / 3, about **0.58**.

MRR suits questions with a single right answer chunk. It ignores any relevant chunks after the first.

## nDCG: graded relevance and rank discounts

**nDCG** (normalized discounted cumulative gain) handles several relevant chunks with different grades, for example 3 = answers fully, 1 = tangential, 0 = irrelevant. It rests on two ideas: higher grades are worth more, and a result's value is **discounted** the lower it appears. With the common form:

```text
DCG@k  = sum over i = 1..k of  rel_i / log2(i + 1)
nDCG@k = DCG@k / IDCG@k      (IDCG = DCG of the ideal ordering)
```

Example, k = 4. Your ranking has grades `[2, 3, 0, 1]`; the ideal ordering of the same judged results is `[3, 2, 1, 0]`.

- DCG = 2/1 + 3/1.585 + 0/2 + 1/2.322 = 2 + 1.893 + 0 + 0.431 = **4.323**
- IDCG = 3/1 + 2/1.585 + 1/2 + 0/2.322 = 3 + 1.262 + 0.5 + 0 = **4.762**
- nDCG@4 = 4.323 / 4.762 = **0.91**

A perfect ordering scores 1.0. Dividing by the ideal makes scores comparable across queries, so you can average them.

## Comparing them

- If only the first hit matters: MRR. If several chunks matter, or relevance is graded: nDCG. If you only care about "is it in the top *k* at all": recall@k.
- With one relevant chunk at rank 3, reciprocal rank is 1/3 but nDCG is 1/log2(4) = 0.5, because the two use different discounts. Never compare numbers across metrics.

## Common mistakes

- **Mixing formula variants.** Another common DCG form uses 2^rel - 1 as the gain; it matches the version above for binary relevance but not for graded labels. Use one implementation consistently, and say which.
- **Trusting weak labels.** These metrics are only as good as your relevance judgments, so label real queries carefully.
- **Ignoring missing results.** If IDCG is computed only from the results you returned, nDCG does not penalize relevant items that were never returned. Compute IDCG from all judged relevant items at a fixed k, and look at recall@k alongside.
