---
id: mrr-and-ndcg
world: rag
title: MRR and nDCG
prerequisites: [recall-at-k]
difficulty: advanced
lab: mrr-and-ndcg-lab
sources:
  - {title: "Wikipedia: Mean reciprocal rank", url: "https://en.wikipedia.org/wiki/Mean_reciprocal_rank"}
  - {title: "Wikipedia: Discounted cumulative gain", url: "https://en.wikipedia.org/wiki/Discounted_cumulative_gain"}
  - {title: "Wikipedia: Evaluation measures (information retrieval)", url: "https://en.wikipedia.org/wiki/Evaluation_measures_(information_retrieval)"}
last_verified: 2026-12-27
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
  - id: q-mrr-and-ndcg-5
    type: match_pairs
    prompt: "Match each measure to what it computes."
    pairs:
      - ["Reciprocal rank", "1 divided by the rank of the first relevant result"]
      - ["Recall@k", "Share of the relevant items that appear in the top k"]
      - ["DCG", "Graded relevance, discounted by log2(rank + 1), summed"]
      - ["nDCG", "DCG divided by the DCG of the ideal ordering"]
---
## What it is

A retrieval system returns a **ranking**: a list of results in order, where **rank 1** is the first position. To score it you need **relevance judgments**: labels saying how useful each result is for the query. Labels can be **binary** (relevant or not, 1 or 0) or **graded** (for example 0 to 3, where 3 means "answers it fully").

**Recall@k** tells you whether the relevant chunks made it into the top *k*, but not *where*. Two metrics add sensitivity to position:

- **Reciprocal rank (RR)** of one query is 1 divided by the rank of the *first* relevant result, or 0 if none appears. **Mean reciprocal rank (MRR)** is the average of RR over a set of queries.
- **Discounted cumulative gain (DCG)** adds up the graded relevance of the results, **discounting** (shrinking) each one the lower it ranks. **Normalized DCG (nDCG)** divides by the best DCG possible, so scores fall between 0 and 1.

## Why it matters

In RAG, order matters: rerankers set it, and many systems send only the top few chunks to the model. Recall@20 is the same whether the right chunk sits at rank 1 or rank 20, yet rank 20 may never reach the prompt. Without rank-aware metrics you cannot tell whether a reranker, a new embedding model or a query rewrite actually moved good chunks upward.

## When to use it

- **MRR** when each question has essentially one right chunk or you care how soon the first good one shows up.
- **nDCG@k** when several chunks matter, or relevance comes in grades.
- **Recall@k** when you only care whether the evidence is somewhere in the top *k*.

Use them on a fixed set of real questions with labelled chunks, to compare two pipelines or to catch regressions. If you cannot label anything yet, build a small labelled set first; the metrics are only as good as the labels.

## How it works

**Reciprocal rank and MRR.** RR is 1, 1/2, 1/3, ... for a first hit at rank 1, 2, 3, ..., and 0 for no hit. MRR averages it over queries:

```text
MRR = (1 / number of queries) * sum of RR over the queries
```

Only the first relevant result counts; later ones are ignored. (Mean average precision is an alternative when later hits matter.)

**DCG.** The usual form is

```text
DCG@k = sum for i = 1..k of  grade_i / log2(i + 1)
```

The divisor is 1 at rank 1, about 1.585 at rank 2, 2 at rank 3 and about 2.322 at rank 4, so each position is worth less. Two assumptions sit behind it: relevant results are more useful earlier, and higher grades are more useful than lower ones.

**nDCG.** Sort the judged results from highest to lowest grade to get the **ideal** ordering, compute its DCG (IDCG), then divide:

```text
nDCG@k = DCG@k / IDCG@k
```

A perfect ranking scores 1. Because of the division, different queries become comparable and can be averaged.

## Types and variants

| Measure | Relevance | Looks at | Weak spot |
|---|---|---|---|
| RR / MRR | Binary | First relevant result only | Ignores every later relevant result |
| DCG | Graded | Whole top *k*, discounted | Raw value depends on the query, so it cannot be averaged fairly |
| nDCG@k | Graded | Whole top *k*, normalized | Needs good judgments and an ideal ordering |

DCG has a second common form that uses `2^grade - 1` as the gain, which rewards highly relevant results more strongly. It gives the same result as the linear form for binary labels but not for graded ones. The log base also affects values in that form. Pick one formula, write it down, and use it everywhere.

## Worked example

**MRR.** Three queries have their first relevant chunk at ranks 2, 1 and 4:

```text
MRR = (1/2 + 1/1 + 1/4) / 3 = 1.75 / 3 = 0.5833
```

**nDCG@4.** Your ranking has grades `[2, 3, 0, 1]`, and all four judged chunks are those four, so the ideal ordering is `[3, 2, 1, 0]`.

| Rank i | log2(i+1) | Your grade | Your term | Ideal grade | Ideal term |
|---|---|---|---|---|---|
| 1 | 1.000 | 2 | 2.0000 | 3 | 3.0000 |
| 2 | 1.585 | 3 | 1.8928 | 2 | 1.2619 |
| 3 | 2.000 | 0 | 0.0000 | 1 | 0.5000 |
| 4 | 2.322 | 1 | 0.4307 | 0 | 0.0000 |
| **Sum** | | | **4.3235** | | **4.7619** |

nDCG@4 = 4.3235 / 4.7619 = **0.908**. Now suppose a fifth chunk with grade 3 was judged relevant but your system never returned it. The ideal ordering becomes `[3, 3, 2, 1]` with IDCG 6.3235, so nDCG@4 falls to 4.3235 / 6.3235 = **0.684**. The metric noticed the missing chunk because the ideal was built from all judged results.

## Common mistakes

- **Comparing numbers across metrics.** With one relevant chunk at rank 3, RR is 1/3 but nDCG is 1/log2(4) = 0.5. The discounts differ.
- **Building the ideal from the returned list only.** nDCG does not penalize relevant items that were never returned unless the ideal ordering covers all judged relevant items. Use a fixed *k*, and read recall@k beside it.
- **Mixing formula variants** between runs or tools, which makes scores incomparable.
- **Expecting a penalty for bad results.** nDCG with non-negative grades does not punish irrelevant results that appear lower down: rankings with grades `1, 1, 1` and `1, 1, 1, 0` score the same.
- **Trusting weak labels.** Sloppy judgments give precise-looking but meaningless scores.
- **Using nDCG@1 when many results are equally good.** It sees only the first result.

## Key takeaways

- MRR rewards putting the first relevant result high; it averages 1 / rank (0 when absent) over queries.
- DCG sums grades discounted by log2(rank + 1); nDCG divides by the ideal DCG so scores lie between 0 and 1.
- Build the ideal ordering from all judged results and fix *k*, or missing relevant chunks will not be penalized.
- State the formula variant you use, and never compare numbers across different metrics.
