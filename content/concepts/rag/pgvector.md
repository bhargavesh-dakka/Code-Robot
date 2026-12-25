---
id: pgvector
world: rag
title: pgvector
prerequisites: [vector-databases]
difficulty: intermediate
lab: null
sources:
  - {title: "pgvector README", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-25
questions:
  - id: q-pgvector-1
    type: match_pairs
    prompt: "Match each pgvector operator to the measure it computes."
    pairs:
      - ["<->", "L2 (Euclidean) distance"]
      - ["<#>", "Negative inner product"]
      - ["<=>", "Cosine distance"]
      - ["<+>", "L1 distance"]
  - id: q-pgvector-2
    type: fill_blank
    prompt: "To enable pgvector in a database you run CREATE EXTENSION ___;"
    accepted: [vector]
  - id: q-pgvector-3
    type: multiple_choice
    prompt: "Your queries use ORDER BY embedding <=> query. Which operator class should the HNSW index use?"
    options:
      - "vector_l2_ops"
      - "vector_ip_ops"
      - "vector_cosine_ops"
      - "vector_l1_ops"
    correct: 2
  - id: q-pgvector-4
    type: multiple_choice
    prompt: "Which statement about pgvector's two index types matches its documentation?"
    options:
      - "IVFFlat builds faster and uses less memory, but has the lower speed-recall trade-off"
      - "HNSW needs training data in the table before the index can be created"
      - "Adding either index keeps results identical to exact search"
      - "IVFFlat should be created on an empty table"
    correct: 0
---
**pgvector** is an open-source extension that adds vector storage and similarity search to PostgreSQL. It lets you keep embeddings in the same database, and even the same table, as the rest of your application data.

## Why it matters

If you already run Postgres, pgvector avoids a second system. You keep transactions, joins, backups and ordinary SQL, and can filter vector results with a normal `WHERE` clause.

## Basic use

```sql
CREATE EXTENSION vector;                       -- once per database
CREATE TABLE chunks (
  id bigserial PRIMARY KEY,
  source text,
  body text,
  embedding vector(3)                          -- dimensions must match your model
);
SELECT id, body FROM chunks
ORDER BY embedding <=> '[3,1,2]' LIMIT 5;      -- nearest by cosine distance
```

The distance operators are `<->` (L2), `<#>` (negative inner product), `<=>` (cosine distance) and `<+>` (L1). Binary vectors also have Hamming and Jaccard operators. `<#>` is negative because Postgres index scans only support ascending order; multiply by -1 to get the inner product. For cosine similarity use `1 - (embedding <=> query)`.

## Exact by default, approximate with an index

With no vector index, pgvector does **exact** search with perfect recall. Adding an index switches to **approximate** search, which trades recall for speed, so results can change after you add one. Two index types exist:

- **HNSW:** a multilayer graph with a better speed-recall trade-off, but slower builds and more memory. It can be created on an empty table.
- **IVFFlat:** divides vectors into lists and searches a subset. Faster to build and smaller, but a weaker trade-off. Create it *after* the table has data, and tune `lists` and `ivfflat.probes`.

You add an index per distance function you use, with the matching operator class:

```sql
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);
SET hnsw.ef_search = 100;   -- higher: better recall, slower queries
```

## Filtering and hybrid search

A `WHERE` clause combined with `ORDER BY ... LIMIT` is the normal way to filter. The documentation suggests an ordinary index on the filter column as a good starting point, and partial indexes or partitioning when you filter on a few or many distinct values. It also says pgvector can be combined with Postgres full-text search for hybrid search.

## A common mistake

Adding an approximate index and never checking recall. Compare indexed results against exact ones on sample queries, then adjust settings such as `ef_search`.
