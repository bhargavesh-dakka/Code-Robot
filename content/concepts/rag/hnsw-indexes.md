---
id: hnsw-indexes
world: rag
title: HNSW Indexes
prerequisites: [vector-databases]
difficulty: advanced
lab: hnsw-indexes-lab
sources:
  - {title: "Malkov & Yashunin: Hierarchical Navigable Small World graphs (arXiv 1603.09320)", url: "https://arxiv.org/abs/1603.09320"}
  - {title: "hnswlib: HNSW algorithm parameters", url: "https://github.com/nmslib/hnswlib/blob/master/ALGO_PARAMS.md"}
  - {title: "pgvector README: indexing and HNSW", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-27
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
## What it is

**Nearest-neighbour search** finds the stored vectors closest to a query vector. **Exact** search compares the query with every stored vector. That is fine for thousands of vectors and slow for millions. **Approximate nearest-neighbour (ANN)** search uses an **index**, a helper data structure, to inspect only a small part of the data. In return it may occasionally miss a true neighbour.

**HNSW** (Hierarchical Navigable Small World) is one of the most widely used ANN indexes. It was introduced by Malkov and Yashunin. It stores vectors as a **proximity graph**: each vector is a node, linked to a few vectors near it. Searching means walking this graph toward the query.

## Why it matters

A RAG system embeds every chunk and, for each question, looks up the nearest chunk vectors. As the collection grows, scanning everything becomes the bottleneck. HNSW makes the lookup fast enough for interactive use. The price is that results can differ from exact search, which is why you measure recall (against exact results) and tune the index.

## When to use it

- **Use** it when you have a large collection, frequent queries and latency matters.
- **Skip** it for small tables: pgvector's README says exact search is the default and gives perfect recall. You add an approximate index only when speed requires it.
- **Compare** it with other index types. pgvector says HNSW has a better speed-versus-recall trade-off than its IVFFlat index, but builds more slowly and uses more memory.

## How it works

Two ideas combine. First, a **greedy walk** on a graph: from your current node, look at its neighbours, move to the one closest to the query if it is closer than where you are, and stop when no neighbour is closer. Such a stopping point is a **local minimum**. It may not be the true nearest vector, because a better one may be reachable only through a worse step.

Second, **layers**. Each vector is placed in the bottom layer, and the maximum layer it also appears in is chosen at random with exponentially decreasing probability. So upper layers hold few vectors and have long-range links, like express lanes, similar in spirit to a skip list. The search:

1. Starts at an entry point in the **top** layer.
2. Walks greedily to a local minimum in that layer.
3. Drops to the next layer, starting from that node, and repeats.
4. In the **bottom** layer, keeps a dynamic list of the best candidates (its size is `ef`) instead of a single path, and returns the best *k*.

The paper reports roughly logarithmic scaling of search cost. Note that search is approximate by design: the walk can end in a local minimum, and the candidate list lets the bottom layer look beyond a single path.

## Types and variants

| Index | Idea | Trade-off (per pgvector's README) |
|---|---|---|
| Exact scan | Compare with every vector | Perfect recall; slow at scale |
| IVFFlat | Divide vectors into lists, search the lists closest to the query | Faster builds, less memory, lower speed-recall performance than HNSW; needs data present when built |
| HNSW | Layered proximity graph | Better speed-recall; slower build, more memory; can be created on an empty table |

HNSW parameters (check your database for exact names and defaults):

- **m / M:** how many connections each vector keeps. Per hnswlib, higher values work better for data with high intrinsic dimensionality or when high recall is needed, and raise memory use.
- **ef_construction:** candidate-list size while building. Higher gives a better index but a slower build.
- **ef_search / ef:** candidate-list size at query time. Higher gives better recall and slower queries. hnswlib says it cannot be lower than the number of neighbours *k* you ask for.

```sql
-- pgvector
CREATE INDEX ON items USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);
SET hnsw.ef_search = 100;
```

## Worked example

A toy one-layer graph, a simplification of the real structure. Six points on a line, x = 0, 1, 2, 3, 4, 5 (ids A to F), each linked to its neighbours. The query sits at (4.2, 0.1). Distances to the query are about 4.20, 3.20, 2.20, 1.20, 0.22 and 0.81 for A to F.

Greedy walk from A: A to B to C to D to E. At E, the neighbours D (1.20) and F (0.81) are both farther than E (0.22), so the walk stops. Four hops, correct answer E.

Add a sparse top layer linking only A, C and E. The walk goes A to C to E in two hops, then drops to the bottom layer, where E is already best. Fewer hops is the point of layers.

Now a failure. Points at x = 0 (U), 4 (V), 2 (W) and 10 (Z), linked U-V, V-W, W-Z, with the query at x = 10. From U (distance 10), V (6) is closer, so the walk moves there. V's neighbours are U (10) and W (8), both worse, so it stops at V, a local minimum. The true nearest is Z. This is why HNSW is approximate and why `ef` matters. The lab lets you run this.

## Common mistakes

- **Forgetting it is approximate.** Measure recall against exact results on your own data, then tune `ef_search` until speed and recall suit you.
- **Cranking every knob.** Larger values cost memory, build time or latency. Change one parameter at a time and re-measure.
- **Using the wrong distance operator class.** Build the index for the distance function your queries use.
- **Treating the index as the whole retrieval stack.** It finds the nearest *vectors*. Whether those are the right *chunks* is a separate question that metrics such as recall@k answer.

## Key takeaways

- HNSW is a layered proximity graph. Sparse upper layers give long hops; the dense bottom layer refines.
- Search walks greedily toward the query, which is fast but approximate: it can stop at a local minimum.
- `ef_search` trades recall for speed at query time; `m` and `ef_construction` shape the graph at build time.
- Exact search is the baseline with perfect recall; add HNSW when scale demands it and measure what you lose.
