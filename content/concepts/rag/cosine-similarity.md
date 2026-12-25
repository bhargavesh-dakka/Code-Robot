---
id: cosine-similarity
world: rag
title: Cosine Similarity
prerequisites: [embeddings]
difficulty: beginner
lab: null
sources:
  - {title: "scikit-learn docs: Pairwise metrics (cosine similarity)", url: "https://scikit-learn.org/stable/modules/metrics.html#cosine-similarity"}
  - {title: "pgvector README (distance operators, cosine similarity)", url: "https://github.com/pgvector/pgvector"}
  - {title: "Sentence Transformers docs: Semantic Search", url: "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"}
last_verified: 2026-12-25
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
---
**Cosine similarity** measures how closely two vectors point in the same direction. In RAG it is a common way to score how related a query embedding is to a chunk embedding.

## The idea

Think of each vector as an arrow. Cosine similarity is the cosine of the angle between two arrows. Arrows pointing the same way score 1, arrows at a right angle score 0, and arrows pointing in opposite directions score -1. Crucially, it ignores **length**: a vector and a longer copy of it that points the same way are perfectly similar.

It is the dot product of the two vectors after each has been scaled to length 1 (L2-normalised).

```text
cosine(a, b) = (a . b) / (|a| * |b|)
```

## A tiny worked example

Let a = [1, 2, 2] and b = [2, 1, 2].

- Dot product: 1*2 + 2*1 + 2*2 = 2 + 2 + 4 = 8
- Length of a: sqrt(1 + 4 + 4) = 3. Length of b: sqrt(4 + 1 + 4) = 3.
- Cosine similarity: 8 / (3 * 3) = 8/9, about 0.89.

Now take c = [2, 4, 4], which is a doubled. Its dot product with a is 18, its length is 6, so 18 / (3 * 6) = 1. Same direction, similarity 1.

## Similarity versus distance

Vector databases typically sort by a **distance**, where smaller means closer. pgvector's cosine distance operator `<=>` returns a distance, and its documentation gives the conversion `1 - cosine distance` for cosine similarity. So a distance of 0.1 means a similarity of 0.9. Always check which of the two a tool returns before comparing numbers or setting a threshold.

## Normalised vectors

If every vector has already been scaled to length 1, the lengths in the formula are all 1 and cosine similarity equals the plain dot product. pgvector's documentation notes that, for exact search over such vectors, the inner product operator performs best. Check your embedding provider's documentation to see whether its vectors are already normalised.

## A common mistake

Treating a score as an absolute measure of relevance. A cosine of 0.8 means "fairly close in this model's space", not "80% relevant". Scores from different embedding models are not comparable, and a good cutoff must be found by testing on your own data.
