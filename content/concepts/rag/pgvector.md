---
id: pgvector
world: rag
title: pgvector
prerequisites: [vector-databases]
difficulty: intermediate
lab: pgvector-lab
sources:
  - {title: "pgvector README", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-28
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
## What it is

**pgvector** is an open-source extension for PostgreSQL, the widely used relational database. It adds a column type for **vectors** (fixed-length lists of numbers, such as embeddings), operators that measure the distance between two vectors, and indexes that speed up finding the nearest ones. You keep embeddings in the same database, and the same table, as the rest of your application data.

Searching for the vectors closest to a query vector is called **nearest-neighbour search**. In pgvector it is ordinary SQL: sort rows by a distance operator and take the first few.

## Why it matters

If your application already runs on Postgres, pgvector avoids operating a second system just for vectors. The README lists what you keep: transactions, point-in-time recovery, joins and all the usual Postgres features. A chunk's text, its metadata and its embedding live in one row, so you can filter with a plain `WHERE` clause and join to other tables.

The cost is that you take on vector-specific tuning inside Postgres (index choice, memory, recall) instead of using a product built only for that.

## When to use it

- You already use Postgres and your collection is of a size one database can handle.
- You want vector search combined with relational filters, joins or transactions.
- You want a simple start for a RAG prototype, with the option to measure and switch later.

Consider a dedicated vector database instead when your scale, latency needs or operations team make one more attractive. The README describes vertical and horizontal scaling options and quantization, but you should benchmark with your own data.

## How it works

Enable the extension once per database, create a table, insert rows and query:

```sql
CREATE EXTENSION vector;
CREATE TABLE items (id bigserial PRIMARY KEY, embedding vector(3));
INSERT INTO items (embedding) VALUES ('[1,2,3]'), ('[4,5,6]');
SELECT * FROM items ORDER BY embedding <-> '[3,1,2]' LIMIT 5;
```

`vector(3)` means 3 dimensions; use your embedding model's dimension count. The operator in the `ORDER BY` decides what "nearest" means:

| Operator | Returns |
|---|---|
| `<->` | L2 (Euclidean) distance |
| `<#>` | the **negative** inner product |
| `<=>` | cosine distance |
| `<+>` | L1 distance |

(Binary vectors also have Hamming and Jaccard operators.) All of them are sorted ascending, smaller meaning nearer. The inner product is negated because, per the README, Postgres only supports ascending-order index scans on operators. To read the real inner product multiply by -1. Cosine similarity is `1 - cosine distance`.

**Exact search is the default.** With no vector index, Postgres compares the query with every row, which gives perfect recall (it never misses a true nearest neighbour). **Adding an approximate index** trades some recall for speed, and unlike most indexes it can change which rows a query returns. Create one index per distance function you use, with the matching operator class (`vector_l2_ops`, `vector_ip_ops`, `vector_cosine_ops`, `vector_l1_ops`).

## Types and variants

**Index types**

| | HNSW | IVFFlat |
|---|---|---|
| Structure | A multilayer graph | Vectors divided into lists; only the nearest lists are searched |
| Speed-recall trade-off | Better | Lower |
| Build time and memory | Slower, more memory | Faster, less memory |
| Needs data first? | No (no training step) | Yes: create it after the table has data |
| Main knobs | `m`, `ef_construction`, query-time `hnsw.ef_search` | `lists`, query-time `ivfflat.probes` |

For both, a higher query-time value (`ef_search`, `probes`) improves recall and slows the query. For IVFFlat the README suggests starting with `lists` of rows / 1000 (up to 1M rows) and `probes` of the square root of `lists`.

**Storage types.** `vector` is single precision. `halfvec` (half precision), `bit` (binary) and `sparsevec` (sparse) exist for smaller working sets or other data. Each has its own operator classes and its own limit on indexed dimensions, so check the README's supported-types list for the current figures.

**Filtering.** A `WHERE` clause combined with `ORDER BY ... LIMIT` is the normal way. The README suggests starting with an ordinary index on the filter column, partial indexes when you filter on only a few distinct values, and partitioning when you filter on many. For tenants that share an approximate index, one tenant's vectors can affect recall and speed for others, so it recommends list partitioning or separate tables.

**Hybrid search.** The README pairs pgvector with Postgres full-text search and combines results with reciprocal rank fusion or a cross-encoder (see the hybrid search lesson).

## Worked example

The README's rows are `[1,2,3]` and `[4,5,6]`, and the query is `[3,1,2]`.

| Row | `<->` L2 | `<#>` | `<=>` cosine distance |
|---|---|---|---|
| `[1,2,3]` | 2.449 | -11 | 0.2143 |
| `[4,5,6]` | 5.745 | -29 | 0.1167 |

- `<->` ranks `[1,2,3]` first, because it is closer in space (2.449 versus 5.745).
- `<#>` ranks `[4,5,6]` first. Its inner product is 29 versus 11, so its negative, -29, is the smaller value.
- `<=>` also ranks `[4,5,6]` first: the angle to the query is smaller, so the cosine distance 0.1167 is below 0.2143. Its cosine similarity is `1 - 0.1167`, about 0.883.

Same data, same query, different operator, different winner. The README says that if your vectors are normalised to length 1, inner product gives the best performance for exact search. For unit-length vectors all three operators produce the same ordering, so the choice mostly affects speed. Use the measure your embedding model recommends.

## Common mistakes

- **Mixing operator and operator class.** An HNSW index built with `vector_l2_ops` will not serve `<=>` queries. Match them.
- **Forgetting that `<#>` is negative.** Sorting its output descending, or reading -29 as "worse" than -11, gets the order backwards.
- **Adding an approximate index and never checking recall.** Compare indexed results with exact ones on sample queries, then raise `ef_search` or `probes` if needed.
- **Building IVFFlat on an empty table.** It needs existing data to form good lists. Build it after loading, and load data before creating any index for faster builds.
- **A distance filter that bypasses the index.** The README says to combine a distance condition with `ORDER BY` and `LIMIT` to use an index, and shows a materialized CTE pattern for filtering by distance.

## Key takeaways

- pgvector turns Postgres into a vector store: a `vector` column plus `<->`, `<#>`, `<=>` and `<+>` operators.
- Search is exact by default; HNSW and IVFFlat make it approximate, trading recall for speed.
- `<#>` returns the negative inner product so that ascending order still means nearest.
- Create the index for the operator you actually query with, and measure recall.
- Filters, joins and full-text search work alongside vector search because it is all SQL.
