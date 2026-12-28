---
id: metadata-filtering
world: rag
title: Metadata Filtering
prerequisites: [vector-databases, chunking-strategies]
difficulty: intermediate
lab: metadata-filtering-lab
sources:
  - {title: "Qdrant docs: Filtering", url: "https://qdrant.tech/documentation/search/filtering/"}
  - {title: "Qdrant docs: Filtering in Vector Search - When to Use What", url: "https://qdrant.tech/documentation/search-design/vector-search-filtering/"}
  - {title: "LangChain docs: Chunk documents for retrieval (chunk metadata)", url: "https://docs.langchain.com/oss/python/langchain/chunking.md"}
  - {title: "pgvector README (filtering, multitenancy)", url: "https://github.com/pgvector/pgvector"}
last_verified: 2026-12-28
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
  - id: q-metadata-filtering-4
    type: match_pairs
    prompt: "Match each term to what it means in filtered vector search (using Qdrant's vocabulary)."
    pairs:
      - ["Pre-filtering", "Apply the filter first, then score the points that remain"]
      - ["Post-filtering", "Search first, then drop results that fail the filter"]
      - ["must clause", "Every listed condition has to hold (AND)"]
      - ["should clause", "At least one listed condition has to hold (OR)"]
---
## What it is

**Metadata** is the information stored next to a chunk besides its text and vector: the source file, section heading, page, date, language, customer, category and so on. **Metadata filtering** restricts a vector search to the chunks whose metadata satisfies a condition, such as `department = "HR"` or `year >= 2024`.

Similarity decides the **order** of the results. The filter decides which chunks are **allowed to appear** at all. Qdrant, a vector database, calls this stored metadata a *payload*; other systems use other names for the same idea.

## Why it matters

An embedding captures meaning, but it cannot reliably carry every constraint. Qdrant's documentation says conditions are important when it is impossible to express all features of an object in the embedding, and names stock availability, user location and desired price range as examples. Its guide gives a shopper searching for laptops under $1000: plain vector search can still return laptops over that price, while a payload filter guarantees every result meets the constraint.

Filters also scope a search to one product, document, language or customer. Without them you either show wrong results (a 2019 policy to someone asking about 2025) or, worse, leak one customer's data to another.

## When to use it

- The question contains a hard constraint: a date range, a category, a language, a price.
- Different users may see different data (permissions, tenants).
- You want to search inside one document or section.

Skip it when you search a small, uniform collection with no constraints, or when a fuzzy preference would be better handled by ranking than by a strict yes/no.

## How it works

1. **At ingestion**, attach metadata to every chunk. Chunking tools add some automatically: LangChain can record the headings that contain a chunk, and `add_start_index` records where a chunk begins in its source. Source, section and position also let you cite answers later.
2. **At query time**, build a filter from the question or from the user's context.
3. **The engine** combines the filter with similarity ranking.

```text
query:  "parental leave policy"
filter: department = "HR" AND year >= 2024
```

Engines differ in *when* they apply the filter:

- **Post-filtering** runs the vector search first and then drops results that fail the filter. If many of the top results fail, you get fewer results than you asked for.
- **Pre-filtering** applies the filter first and then compares the query with every matching point. The results are exact, but scoring every match is expensive when many points pass.
- **Filtering during the search.** Qdrant does this so you do not have to choose. Its query planner estimates how many points match from the payload indexes. When few match it scores them directly (exact results); when many match it searches its graph index while skipping points that fail the filter.

## Types and variants

**Filter logic.** Qdrant combines conditions in clauses: `must` (all conditions hold, like AND), `should` (at least one holds, like OR) and `must_not` (none of the conditions holds), and clauses can be nested to build any boolean expression. Conditions can match exact values or ranges.

**Where the filter runs**

| System | How filtering is done |
|---|---|
| Qdrant | Create payload indexes on every field you filter on, ideally before ingesting data. Different index types suit different conditions (for example keyword for exact strings, integer or float for ranges). |
| pgvector | A normal `WHERE` clause with `ORDER BY ... LIMIT`. The README suggests an index on the filter column, partial indexes for a few distinct values, or partitioning for many. |

**Multiple tenants.** Qdrant advises one collection with a tenant field that every query filters on, marked as the tenant field in its index. The pgvector README warns that tenants sharing an approximate index can affect each other's recall and speed, and suggests list partitioning or separate tables for isolation.

## Worked example

A toy collection of six chunks with 2-number vectors, searched with the query `[1, 0]`. Cosine similarity to the query is in the last column.

| id | dept | year | similarity |
|---|---|---|---|
| c1 | eng | 2024 | 1.000 |
| c2 | eng | 2023 | 0.995 |
| c3 | eng | 2024 | 0.976 |
| c4 | hr | 2024 | 0.707 |
| c5 | hr | 2023 | 0.217 |
| c6 | hr | 2024 | 0.000 |

Ask for the top 3 chunks with `dept = hr`:

- **Pre-filtering** keeps c4, c5, c6 first, then ranks them: result `c4, c5, c6`.
- **Post-filtering** takes the overall top 3 (`c1, c2, c3`, all `eng`) and then drops what fails the filter: **no results at all**.

A milder case: top 2 with `dept = eng AND year = 2024`. Pre-filtering returns `c1, c3`. Post-filtering takes `c1, c2`, drops `c2` (year 2023) and returns only `c1`: one of the two slots was wasted on a chunk that failed the filter.

## Common mistakes

- **Filtering on metadata you never stored, or stored inconsistently** ("HR", "hr", "Human Resources"). Decide the allowed values up front and normalise during ingestion.
- **Naive post-filtering.** It silently returns too few results. Prefer an engine that filters during the search, or check the count and widen the search.
- **No index on the filter field.** Qdrant's guide says that without a payload index its planner cannot estimate how many points match, and it has to read payloads to evaluate the filter.
- **Wrong condition type.** Qdrant rejects an exact `match` on a float and expects a `range`. For arrays of objects, two plain conditions can each match different elements, so use a nested filter.
- **Treating similarity as access control.** Filter every query by tenant or permission. Do not count on the scores to keep one customer's chunks away from another's.

## Key takeaways

- A metadata filter enforces hard constraints that embeddings cannot guarantee; similarity then ranks what remains.
- Store useful, consistently named metadata (source, section, position, date, tenant) when you chunk.
- Pre-filtering is exact but can be costly, post-filtering can return fewer than k results, and engines such as Qdrant filter during the search.
- Index the fields you filter on, and isolate tenants deliberately.
