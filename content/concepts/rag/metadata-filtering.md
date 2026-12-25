---
id: metadata-filtering
world: rag
title: Metadata Filtering
prerequisites: [vector-databases, chunking-strategies]
difficulty: intermediate
lab: null
sources:
  - {title: "Qdrant docs: Filtering", url: "https://qdrant.tech/documentation/search/filtering/"}
  - {title: "Qdrant docs: Filtering in Vector Search - When to Use What", url: "https://qdrant.tech/documentation/search-design/vector-search-filtering/"}
  - {title: "LangChain docs: Chunk documents for retrieval (chunk metadata)", url: "https://docs.langchain.com/oss/python/langchain/chunking.md"}
  - {title: "pgvector README (filtering, multitenancy)", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-25
questions:
  - id: q-metadata-filtering-1
    type: multiple_choice
    prompt: "A shopper asks for 'laptops under 1000'. Why is a metadata filter on price better than relying on the embedding alone?"
    options:
      - "Embeddings cannot represent English"
      - "A filter makes sure every result meets the constraint, which similarity alone does not"
      - "Filters make the query vector shorter"
      - "Filters remove the need to store chunks"
    correct: 1
  - id: q-metadata-filtering-2
    type: fill_blank
    prompt: "Running the vector search first and then dropping results that fail the filter is called ___-filtering."
    accepted: [post, post-filtering, "post filtering"]
  - id: q-metadata-filtering-3
    type: multiple_choice
    prompt: "With post-filtering, what can go wrong when many of the top results fail the filter?"
    options:
      - "The index is deleted"
      - "You get more results than you asked for"
      - "The embeddings change"
      - "You get fewer results than you asked for"
    correct: 3
---
**Metadata filtering** restricts a vector search to chunks whose stored fields (their **metadata**) satisfy a condition, such as `department = "HR"` or `year >= 2024`. Similarity decides the order; the filter decides what is allowed to appear at all.

## Why it matters

Embeddings capture meaning, but they cannot reliably encode every constraint. Qdrant's documentation points to things like stock availability, a user's location or a price range as constraints that are impossible to express fully in an embedding. A filter guarantees every returned result meets them. Filters are also how you scope a search to one product, document, language or customer.

## What to store

Metadata is attached to each chunk during ingestion. Useful fields are the source document, section or heading, page, chunk position, date and any category you will filter on. Chunking tools can add some automatically, for example the headings that contain a chunk or its start offset in the source. The same fields later let you cite where an answer came from.

## How it works

```text
query: "parental leave policy"
filter: department = "HR" AND year >= 2024
step 1: restrict to chunks matching the filter
step 2: rank those chunks by similarity to the query
```

Engines differ in *when* they apply the filter. **Post-filtering** searches first and then drops failures, so if many top results fail you get fewer than requested. **Pre-filtering** filters first and scores every match, which is exact but costly when many chunks pass. Qdrant filters during the search and recommends creating payload indexes on the fields you filter on, ideally before ingesting data. In pgvector you use a `WHERE` clause with `ORDER BY ... LIMIT`, and it suggests a regular index on the filter column, partial indexes or partitioning.

## Multi-tenant data

pgvector's documentation notes that when tenants share an approximate index, one tenant's vectors can affect recall and speed for others, and suggests list partitioning or separate tables for isolation. Do not rely on a similarity score alone to keep one customer's data away from another.

## A common mistake

Filtering on metadata you never stored, or stored inconsistently ("HR", "hr", "Human Resources"). Decide the allowed values up front and normalise them during ingestion.
