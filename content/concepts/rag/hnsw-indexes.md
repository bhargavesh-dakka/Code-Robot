---
id: hnsw-indexes
world: rag
title: HNSW Indexes
prerequisites: [vector-databases]
difficulty: advanced
lab: null
sources:
  - {title: "Malkov & Yashunin: Hierarchical Navigable Small World graphs (arXiv 1603.09320)", url: "https://arxiv.org/abs/1603.09320"}
  - {title: "hnswlib: HNSW algorithm parameters", url: "https://github.com/nmslib/hnswlib/blob/master/ALGO_PARAMS.md"}
  - {title: "pgvector README: HNSW", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-25
questions:
  - id: q-hnsw-indexes-1
    type: multiple_choice
    prompt: "Why does HNSW keep several layers instead of one flat graph?"
    options:
      - "Each layer stores a different embedding model's vectors"
      - "Sparse upper layers let the search take big steps first, and the dense bottom layer refines the result"
      - "Layers hold different metadata filters"
      - "The layers guarantee the exact nearest neighbours are always returned"
    correct: 1
  - id: q-hnsw-indexes-2
    type: match_pairs
    prompt: "Match each HNSW parameter to its role."
    pairs:
      - ["m (or M)", "Maximum number of connections each vector keeps per layer"]
      - ["ef_construction", "Candidate-list size used while building the graph"]
      - ["ef_search (or ef)", "Candidate-list size used while answering a query"]
  - id: q-hnsw-indexes-3
    type: ordering
    prompt: "Order how an HNSW query proceeds."
    items:
      - "Start at the entry point in the top layer"
      - "Hop to linked vectors that are closer to the query"
      - "Drop down a layer from the best vector found"
      - "Repeat until the bottom layer, then keep the best candidates"
      - "Return the k nearest candidates"
  - id: q-hnsw-indexes-4
    type: multiple_choice
    prompt: "Your HNSW index misses too many true neighbours (low recall). You want to improve recall while still using the index, without rebuilding it. Which change fits?"
    options:
      - "Lower the query-time candidate-list size (ef_search)"
      - "Drop the index and rely on a linear scan of every vector"
      - "Raise the query-time candidate-list size (ef_search), accepting slower queries"
      - "Reduce k to 1 so fewer results are missed"
    correct: 2
---
**HNSW** (Hierarchical Navigable Small World) is a popular index for **approximate nearest-neighbour (ANN)** search. Exact search compares a query vector with every stored vector. That is fine for thousands of vectors but slow for millions. An ANN index answers faster by checking only a smart subset, accepting that it may occasionally miss a true neighbour.

## The idea

HNSW links each vector to some nearby vectors, forming a **proximity graph**, and stacks several such graphs into **layers**. Per the original paper, each vector is assigned a top layer at random with exponentially decreasing probability, so upper layers hold few vectors and the bottom layer holds all of them. Upper layers act like express lanes with long hops; the bottom layer is the dense local map. The paper reports roughly logarithmic scaling of search cost, and notes the resemblance to a skip list.

A query starts in the top layer, hops toward vectors closer to the query, drops down a layer, and repeats. At the bottom it explores a list of candidates and returns the best *k*.

## The knobs

These names appear in pgvector and hnswlib (check your database's docs for exact names and defaults):

- **m / M**: the maximum number of connections each vector keeps per layer. Higher values can help at high recall and on data with high intrinsic dimensionality, but use more memory.
- **ef_construction**: candidate-list size while building. Higher gives a better graph but slower builds and inserts.
- **ef_search / ef**: candidate-list size at query time. Higher improves recall at the cost of speed. hnswlib notes it cannot be set below the number of neighbours *k* you request.

```sql
-- pgvector
CREATE INDEX ON items USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);
SET hnsw.ef_search = 100;
```

## Trade-offs

pgvector's README says HNSW gives a better speed-versus-recall trade-off than its IVFFlat index, but builds more slowly and uses more memory. It also notes that an HNSW index can be created on an empty table, because unlike IVFFlat it needs no training step.

## Common mistakes

- **Forgetting it is approximate.** Results with the index can differ from exact search. Measure *recall against exact results* on your own data, then tune `ef_search` until the speed and recall suit you.
- **Cranking every knob.** Bigger values cost memory, build time or latency. Change one parameter at a time and re-measure.
- **Treating the index as the whole retrieval stack.** A fast index returns the nearest *vectors*; whether those are the right *chunks* is a separate question that metrics like recall@k answer.
