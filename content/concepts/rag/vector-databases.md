---
id: vector-databases
world: rag
title: Vector Databases
prerequisites: [embeddings, cosine-similarity]
difficulty: intermediate
lab: null
sources:
  - {title: "Qdrant: What Is a Vector Database?", url: "https://qdrant.tech/articles/what-is-a-vector-database/"}
  - {title: "Qdrant docs: Overview", url: "https://qdrant.tech/documentation/overview/"}
  - {title: "pgvector README (exact vs approximate search)", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-25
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
---
A **vector database** stores embeddings and answers one question quickly: which stored vectors are closest to this query vector? It is the retrieval engine behind many RAG systems.

## Why it matters

An ordinary database finds rows by exact values or keywords. An embedding search needs the *nearest* vectors under a similarity measure such as cosine similarity, which regular indexes are not built for. A vector database stores vectors alongside the rest of your data and indexes them so that nearest-neighbour search stays fast as the collection grows.

## What is stored

In Qdrant, for example, data is organised into collections of **points**. Each point has an ID, a vector, and an optional **payload** (metadata such as source, date or category). When you create a collection you choose the vector size and the distance measure. For RAG you typically store one point per chunk, with the chunk text and its metadata in the payload.

## How a query works

1. The question is embedded into a **query vector** with the same model used at ingestion.
2. The engine compares it with stored vectors and returns the **top-K** closest, where K is a number you choose.
3. Those chunks go to the next stage (reranking, prompt building).

## Exact versus approximate search

Comparing the query with every stored vector is **exact** search. It gives perfect **recall** (it never misses a true nearest neighbour) but gets slower as the collection grows. **Approximate nearest neighbor (ANN)** indexes, such as HNSW and IVFFlat, search only part of the data. As pgvector's documentation puts it, they trade some recall for speed, so an indexed query can return different results from an exact one. Many engines let you tune that trade-off.

## Choosing one

Options include dedicated vector databases and general databases with vector support, such as PostgreSQL with pgvector (next lessons). Ask what you already run, how many vectors you expect, which filters you need, and whether you need keyword search alongside. Dedicated engines can also combine vector search with keyword (lexical) search, which later lessons cover.

## A common mistake

Assuming the store makes retrieval good. It only finds nearest vectors; the quality of results still depends on parsing, chunking and the embedding model. Measure retrieval on real questions before blaming or upgrading the database.
