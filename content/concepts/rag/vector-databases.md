---
id: vector-databases
world: rag
title: Vector Databases
prerequisites: [embeddings, cosine-similarity]
difficulty: intermediate
lab: vector-databases-lab
sources:
  - {title: "Qdrant: What Is a Vector Database?", url: "https://qdrant.tech/articles/what-is-a-vector-database/"}
  - {title: "Qdrant docs: Overview", url: "https://qdrant.tech/documentation/overview/"}
  - {title: "pgvector README (exact vs approximate search)", url: "https://github.com/pgvector/pgvector"}
  - {title: "Sentence Transformers docs: Semantic Search", url: "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"}
last_verified: 2026-12-28
questions:
  - id: q-vector-databases-1
    type: multiple_choice
    prompt: "What does an approximate nearest neighbor index trade away to make queries faster?"
    options:
      - "Some recall: it may miss a few of the true nearest vectors"
      - "The ability to store metadata"
      - "The need to embed documents"
      - "Support for more than one user"
    correct: 0
  - id: q-vector-databases-2
    type: fill_blank
    prompt: "Returning the K stored vectors closest to the query vector is called ___-K retrieval."
    accepted: [top, "top-k"]
  - id: q-vector-databases-3
    type: multiple_choice
    prompt: "In many vector databases, what does one stored record (a 'point') typically contain?"
    options:
      - "Only the original PDF file"
      - "A vector, plus an ID and optional metadata fields"
      - "Only a keyword list"
      - "A trained copy of the language model"
    correct: 1
  - id: q-vector-databases-4
    type: match_pairs
    prompt: "Match each term to its meaning."
    pairs:
      - ["Exact (brute-force) search", "Compares the query with every stored vector and never misses a true nearest neighbour"]
      - ["Approximate (ANN) index", "Searches only part of the data to be faster, so it may miss some true neighbours"]
      - ["Payload", "Metadata stored next to a vector, such as source or category"]
---
## What it is

A **vector database** stores **embeddings** (lists of numbers that represent text, images or other data) and answers one question quickly: which stored vectors are closest to this query vector? Qdrant's introduction describes it as comparing a query vector with stored vectors to find similar items, even when the query uses different words.

Terms you will meet:

- **Point** (or record): one stored item. In Qdrant, a point has an ID, a vector and an optional **payload**, which is metadata such as source, date or category.
- **Collection**: a named set of points you search within. When you create one you choose the vector length and the distance measure.
- **Top-K**: the K closest matches, where K is a number you choose.
- **Index**: an extra data structure that makes search faster.

## Why it matters

A regular database finds rows by exact values, keywords or ranges. Nearest-neighbour search is a different question: "which vectors are most similar to this one?" Comparing the query against every vector works, but its cost grows with the collection. A vector database stores the vectors with their metadata and builds indexes so that search stays fast as the data grows.

Without one, a RAG system either scans everything on each query or has no way to keep vectors, text and metadata together.

## When to use it

- You search by meaning over many chunks and need results quickly.
- You want to filter by metadata at the same time (a later lesson covers this).
- You need to add, update and delete chunks over time.

You can skip a dedicated system for small collections. The Sentence Transformers documentation says that for small corpora, up to about 1 million entries, a manual implementation that embeds everything and compares directly is enough. For a handful of documents, a plain list in memory works.

## How it works

Qdrant describes two paths.

**Ingestion**
1. An embedding model converts each chunk into a vector.
2. The vector, with its ID and payload, is stored, and the database builds an index.

**Query**
3. The question is embedded with the **same** model.
4. The database compares the query vector with the stored vectors and returns the top-K closest, ranked by a distance measure such as cosine or Euclidean.
5. The text behind those vectors goes to the next stage, such as reranking or prompt building.

**Exact versus approximate.** Comparing the query with *every* vector is **exact** search. It has perfect **recall**, meaning it never misses a true nearest neighbour, but it gets slower as data grows. **Approximate nearest neighbor (ANN)** indexes, such as HNSW and IVFFlat, search only part of the data. The pgvector README says they trade some recall for speed, so results after adding an index can differ from exact results.

## Types and variants

| Option | Example | Strength | Watch out for |
|---|---|---|---|
| Dedicated vector database | Qdrant | Built around vector search, with features like payload indexes and hybrid queries | One more system to run |
| Vector extension in a general database | pgvector for PostgreSQL | Keeps vectors with your other data, SQL and transactions | You manage its indexes and settings |
| In-memory scan | A list plus a loop | Simple, exact, good for small data | Cost grows with the number of vectors |

Qdrant also supports sparse vectors (learned term weights) and BM25 full-text search, so one system can run semantic and keyword retrieval together.

## Worked example

**Exact search on a tiny store.** Three points with two-number toy vectors (made up for illustration), and the query [1, 0]:

| Point | Vector | Cosine with the query |
|---|---|---|
| cat | [1, 0.1] | 0.9950 |
| dog | [1, 0.3] | 0.9578 |
| car | [0, 1] | 0.0000 |

Top-2 returns `cat`, then `dog`. Top-10 on this store returns all three, because there are only three points.

**Why indexes exist.** Suppose a collection holds 1,000,000 vectors of 768 numbers each (illustrative sizes). An exact query multiplies and adds 1,000,000 x 768 = 768,000,000 pairs of numbers. Stored as 4-byte single-precision floats, the vectors alone take 1,000,000 x 768 x 4 = 3,072,000,000 bytes, about 3.07 GB. An ANN index avoids most of that work per query, at the price of some recall.

The lab builds the exact version, so you can see the baseline that indexes approximate.

## Common mistakes

- **Expecting the database to fix poor retrieval.** It only finds nearest vectors. Quality still depends on parsing, chunking and the embedding model. Measure retrieval on real questions before blaming or replacing the store.
- **Mixing embedding models.** Queries and chunks must be embedded by the same model, or distances are meaningless.
- **Configuring the wrong size or distance.** The collection's vector length must match the model's output, and the distance measure should match how the model is meant to be compared.
- **Never checking recall.** After adding an approximate index, compare its results with exact search on sample queries.
- **Forgetting that updates need re-embedding.** If a chunk's text changes, its vector must be replaced too.

## Key takeaways

- A vector database stores points (ID, vector, payload) and returns the top-K nearest to a query vector.
- Exact search is perfect but slow at scale; ANN indexes are fast but may miss some true neighbours.
- Dedicated databases and extensions such as pgvector are both valid; choose by what you already run, data size and filtering needs.
- Retrieval quality depends on the whole pipeline, not just the store.
