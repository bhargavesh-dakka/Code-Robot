---
id: data-collection-and-ingestion
world: rag
title: Data Collection and Ingestion
prerequisites: []
difficulty: beginner
lab: null
sources:
  - {title: "Lewis et al.: Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", url: "https://arxiv.org/abs/2005.11401"}
  - {title: "Unstructured docs: Metadata", url: "https://unstructured.readthedocs.io/en/latest/metadata.html"}
  - {title: "Unstructured docs: Document Elements", url: "https://unstructured.readthedocs.io/en/latest/introduction/overview.html"}
last_verified: 2026-12-25
questions:
  - id: q-data-collection-and-ingestion-1
    type: multiple_choice
    prompt: "Your company's refund policy PDF was just replaced with a new version. In a RAG system, what is the right way to make answers reflect it?"
    options:
      - "Retrain the language model on the new PDF"
      - "Add a sentence to every user question asking the model to guess the change"
      - "Re-ingest the changed file so its old content in the store is replaced"
      - "Wait for the model provider to release a newer model"
    correct: 2
  - id: q-data-collection-and-ingestion-2
    type: ordering
    prompt: "Put the typical ingestion stages in order, from source files to a searchable store."
    items:
      - "Collect the raw files from their sources"
      - "Parse them into clean text"
      - "Split the text into chunks"
      - "Embed the chunks and store them"
  - id: q-data-collection-and-ingestion-3
    type: fill_blank
    prompt: "In RAG, new knowledge is added by updating the external data store, not by changing the model's ___."
    accepted: [weights, weight, parameters, parameter, parametric memory]
---
**Retrieval-augmented generation (RAG)** gives a language model information it was not trained on by looking it up at question time. The lookup happens in an external store of your own documents. **Ingestion** is the work of getting those documents into that store in a form that can be searched.

## Why it matters

The original RAG paper split a system into a model's built-in ("parametric") memory and an external, searchable ("non-parametric") memory, and showed that the external memory can be swapped out to update what the system knows. That is the practical appeal: when your documents change, you update the store instead of retraining the model. But the answers can only be as good, and as fresh, as what you ingested.

## The pipeline

Ingestion is usually a chain of stages, each feeding the next:

1. **Collect** files and records from where they live: folders, cloud storage, wikis, ticket systems, databases.
2. **Parse** each one into clean text (the next lesson).
3. **Chunk** the text into pieces of a useful size.
4. **Embed** the chunks as vectors.
5. **Store** the vectors, the chunk text, and metadata in a searchable index.

Libraries such as Unstructured describe the same flow as partitioning, cleaning, chunking and embedding, with connectors for many sources and destinations.

## Record where things came from

While collecting, keep **provenance**: which file or page a piece of text came from and when it last changed. Parsing tools track this kind of metadata, for example file name, file type and last-modified date, because it lets you filter results later and show a source next to an answer. It also tells you what to re-ingest: if a file's modified date changed, replace its old chunks with new ones.

## A common mistake

Treating ingestion as a one-time import. Real document sets change, so plan for **re-ingestion**: give each source a stable identifier, replace (do not just append) the chunks of an updated file, and delete the chunks of files that were removed. Otherwise the store quietly keeps stale and duplicate content, and the model confidently quotes an outdated policy.
