---
id: cosine-similarity
world: rag
title: Cosine Similarity
prerequisites: [embeddings]
difficulty: beginner
lab: cosine-similarity-lab
sources:
  - {title: "scikit-learn docs: Pairwise metrics (cosine similarity)", url: "https://scikit-learn.org/stable/modules/metrics.html#cosine-similarity"}
  - {title: "pgvector README (distance operators, cosine similarity)", url: "https://github.com/pgvector/pgvector"}
  - {title: "OpenAI docs: Vector embeddings (which distance function)", url: "https://developers.openai.com/api/docs/guides/embeddings"}
  - {title: "Sentence Transformers docs: Semantic Search", url: "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"}
last_verified: 2026-12-27
questions:
  - id: q-cosine-similarity-1
    type: multiple_choice
    prompt: "Vector B is exactly the same as vector A, but every number is doubled. What is their cosine similarity?"
    options:
      - "0"
      - "0.5"
      - "2"
      - "1"
    correct: 3
  - id: q-cosine-similarity-2
    type: fill_blank
    prompt: "For a = [1, 2, 2] and b = [2, 1, 2], the dot product is 8 and each vector has length 3, so the cosine similarity is 8 / ___."
    accepted: ["9"]
  - id: q-cosine-similarity-3
    type: multiple_choice
    prompt: "A pgvector query returns a cosine distance of 0.1 for a row. What is that row's cosine similarity to the query?"
    options:
      - "0.1"
      - "0.9"
      - "-0.1"
      - "1.1"
    correct: 1
  - id: q-cosine-similarity-4
    type: match_pairs
    prompt: "Match each cosine similarity value to what it says about two vectors."
    pairs:
      - ["1", "They point in exactly the same direction"]
      - ["0", "They are perpendicular (at a right angle)"]
      - ["-1", "They point in opposite directions"]
---
## What it is

**Cosine similarity** is a number that says how closely two vectors point in the same direction. A **vector** is a list of numbers; in retrieval, each text is turned into a vector called an **embedding**, and cosine similarity scores how related a query embedding is to a chunk embedding.

Picture each vector as an arrow. Cosine similarity is the cosine of the angle between the two arrows. The result runs from -1 to 1:

- **1**: the arrows point the same way.
- **0**: the arrows are at a right angle.
- **-1**: the arrows point in opposite directions.

It ignores **length**. A vector and a longer copy of it that points the same way score exactly 1.

## Why it matters

Retrieval needs one number per candidate so it can rank them. For embeddings, comparing directions is a common choice, and the Sentence Transformers semantic-search example ranks its corpus by cosine similarity. Without a good score, "nearest chunk" has no definition and your search returns noise.

It also makes comparisons robust: two texts can produce vectors of different lengths, and cosine similarity is unaffected by that.

## When to use it

- Ranking chunks against a query in a RAG system.
- Finding near-duplicate texts, or grouping similar ones.
- Any time your embedding provider recommends it. OpenAI's guide recommends cosine similarity for its embeddings.

You can also pick a different measure (see variants below). For vectors that already have length 1, the choice often makes no difference to the ranking.

## How it works

The scikit-learn documentation defines it as the dot product of the two vectors after each is scaled to length 1:

```text
cosine(a, b) = (a . b) / (|a| * |b|)
```

1. **Dot product** `a . b`: multiply matching positions and add the results.
2. **Length** `|a|`: the square root of the sum of the squared numbers (also called the L2 norm).
3. **Divide** the dot product by the product of the two lengths.

Dividing by the lengths is exactly the step that removes length from the answer.

**Edge case.** A vector of all zeros has length 0, so the formula divides by zero. The value is undefined. Libraries and databases may treat it differently, so decide on a rule for your own code and avoid storing zero vectors.

## Types and variants

| Measure | What it returns | Bigger means |
|---|---|---|
| Cosine similarity | Angle-based score from -1 to 1 | more similar |
| Cosine distance | `1 - cosine similarity` | less similar |
| Inner (dot) product | Sum of products; depends on length | usually more similar |
| Euclidean (L2) distance | Straight-line distance between the points | less similar |

pgvector exposes these as operators: `<=>` is cosine distance, `<#>` the **negative** inner product, and `<->` L2 distance. Its README gives `1 - (embedding <=> query)` for cosine similarity. It returns the *negative* inner product because Postgres only supports ascending-order index scans on operators, so smaller always means nearer.

For **unit-length** vectors, the dot product equals cosine similarity, and cosine similarity and Euclidean distance rank results identically. OpenAI states that its embeddings have unit length and gives one example: a cosine similarity of 0.8 corresponds to a squared Euclidean distance of 0.4.

## Worked example

**Same length, different directions.** Let a = [1, 2, 2] and b = [2, 1, 2].

- Dot product: 1x2 + 2x1 + 2x2 = 2 + 2 + 4 = 8
- Lengths: |a| = sqrt(1 + 4 + 4) = 3 and |b| = sqrt(4 + 1 + 4) = 3
- Cosine similarity: 8 / (3 x 3) = 8/9, about 0.889

**Doubling changes nothing.** Let c = [2, 4, 4], which is a doubled. Dot product with a: 18. Lengths: 3 and 6. Cosine: 18 / (3 x 6) = 1.

**Ranking rows.** The pgvector README uses rows [1, 2, 3] and [4, 5, 6] and the query [3, 1, 2]. Using the formula:

| Row | Dot with query | Length | Cosine similarity | Cosine distance |
|---|---|---|---|---|
| [1, 2, 3] | 11 | 3.742 | 0.7857 | 0.2143 |
| [4, 5, 6] | 29 | 8.775 | 0.8833 | 0.1167 |

The query's own length is 3.742. The second row has the larger cosine similarity, so it ranks first. Look at the "Cosine distance" column: smaller is better, and a distance of 0.1 would be a similarity of 0.9.

## Common mistakes

- **Treating the score as relevance.** OpenAI notes that neither similarity nor distance is the probability that a result is relevant. A cosine of 0.8 means "fairly close in this model's space". Find a cutoff by testing labeled queries from your own data, including queries with no good answer.
- **Mixing up similarity and distance.** Some tools return `1 - similarity`, so a smaller number can mean a better match. Check what your tool returns before sorting or thresholding.
- **Comparing scores across models.** Scores from different embedding models are not on a shared scale.
- **Using the raw inner product on vectors with different lengths.** Long vectors get a large score for reasons unrelated to meaning. Normalize first, or use cosine.
- **Ignoring zero vectors.** They produce undefined results, or `NaN`, unless your code handles them.

## Key takeaways

- Cosine similarity compares direction, from -1 (opposite) through 0 (perpendicular) to 1 (same direction), and ignores length.
- It is the dot product divided by the two lengths; for unit vectors it equals the dot product.
- pgvector's `<=>` returns cosine distance, so similarity is `1 - distance`.
- A score is a ranking signal, not a probability.
