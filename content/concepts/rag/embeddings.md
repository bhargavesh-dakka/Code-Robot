---
id: embeddings
world: rag
title: Embeddings
prerequisites: []
difficulty: beginner
lab: null
sources:
  - {title: "OpenAI docs: Vector embeddings", url: "https://developers.openai.com/api/docs/guides/embeddings"}
  - {title: "Sentence Transformers docs: Semantic Search", url: "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"}
  - {title: "Qdrant docs: Overview", url: "https://qdrant.tech/documentation/overview/"}
last_verified: 2026-12-25
questions:
  - id: q-embeddings-1
    type: multiple_choice
    prompt: "You embedded your documents with model A. At query time you embed the question with model B and compare. What is the problem?"
    options:
      - "None; all embedding models share the same space"
      - "The vectors live in different spaces, so the distances are not meaningful"
      - "The query will be rejected for being too short"
      - "The documents will be deleted from the index"
    correct: 1
  - id: q-embeddings-2
    type: fill_blank
    prompt: "An embedding is a list of floating-point numbers, also called a ___."
    accepted: [vector, vectors]
  - id: q-embeddings-3
    type: multiple_choice
    prompt: "Why can a vector search for 'climate change' return a passage about 'global warming' even though they share no words?"
    options:
      - "It secretly runs a thesaurus lookup first"
      - "It matches exact characters but ignores spelling"
      - "The embeddings of the two texts are close because they have similar meaning"
      - "It only returns the longest passage"
    correct: 2
---
An **embedding** is a list of numbers (a **vector**) that represents a piece of text, such as a sentence, a paragraph or a whole chunk. An **embedding model** produces it. The key property is that texts with similar meaning end up with vectors that are close together, and unrelated texts end up far apart.

## Why it matters

Keyword search finds literal matches. An embedding lets you search by meaning, so a question about "climate change" can find a passage about "global warming", and synonyms, abbreviations and some misspellings are handled better. This is a common backbone of RAG retrieval.

## How it works in RAG

1. At ingestion, embed every chunk and store its vector.
2. At query time, embed the user's question with the **same model** into the same vector space.
3. Find the stored vectors closest to the query vector and return those chunks.

"Closeness" is measured with a distance or similarity function, covered in the next lesson.

```python
doc_vectors = [embed(chunk) for chunk in chunks]     # done once, at ingestion
query_vector = embed("How do I reset my password?")  # done per question
```

## Practical points

- **One model per index.** Vectors from different models are not comparable, so if you switch models, re-embed everything.
- **Fixed length.** A model always returns vectors of the same length (its dimensionality). Your vector store must be configured for that length. Some providers let you request shorter vectors.
- **Input limits.** Models accept a limited amount of input per text, which is one reason documents are chunked first.
- **Queries versus documents.** Some models are built for short queries matched to longer passages, and expect queries and documents to be encoded in slightly different ways. Read the model card for the recommended usage.
- **Cost and speed.** Hosted models typically bill by the tokens (small pieces of text) you send; local models cost compute instead. Check the provider's current pricing page and model list rather than relying on remembered numbers.

## A common mistake

Assuming "semantically similar" means "contains the answer". A passage on the same topic can sit close to the question without answering it, and embeddings can be weak on exact identifiers such as error codes or product SKUs. That is why later lessons add keyword search and reranking.
