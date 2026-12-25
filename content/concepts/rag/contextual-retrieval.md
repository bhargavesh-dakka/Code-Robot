---
id: contextual-retrieval
world: rag
title: Contextual Retrieval
prerequisites: [chunking-strategies, hybrid-search]
difficulty: advanced
lab: null
sources:
  - {title: "Anthropic: Introducing Contextual Retrieval", url: "https://www.anthropic.com/research/contextual-retrieval"}
last_verified: 2026-12-25
questions:
  - id: q-contextual-retrieval-1
    type: multiple_choice
    prompt: "What does Contextual Retrieval add to each chunk?"
    options:
      - "A short, model-written note situating the chunk within its whole document, prepended before indexing"
      - "A summary of the entire document appended to the user's question"
      - "The embeddings of neighbouring chunks"
      - "A list of keywords that replaces the chunk's text"
    correct: 0
  - id: q-contextual-retrieval-2
    type: ordering
    prompt: "Order the Contextual Retrieval indexing steps."
    items:
      - "Split each document into chunks"
      - "For each chunk, give a language model the whole document plus the chunk and ask for a short situating context"
      - "Prepend that context to the chunk"
      - "Embed the contextualized chunk and build the BM25 index from it"
  - id: q-contextual-retrieval-3
    type: fill_blank
    prompt: "Contextual Retrieval has two sub-techniques: contextual embeddings and contextual ___, the keyword-search index built from the contextualized text."
    accepted: ["BM25", "bm 25"]
  - id: q-contextual-retrieval-4
    type: multiple_choice
    prompt: "Anthropic reported the top-20 retrieval failure rate falling from 5.7% to 3.7% with contextual embeddings alone. About what relative reduction is that?"
    options:
      - "2%"
      - "57%"
      - "35%"
      - "65%"
    correct: 2
---
Chunking solves one problem and creates another. Small chunks embed and retrieve well, but a chunk often lost the context that made it meaningful. Anthropic's post gives a clear example: a chunk saying "The company's revenue grew by 3% over the previous quarter" does not say *which* company or *which* quarter, so both a vector search and a keyword search can fail to find it for the question "What was ACME Corp's revenue growth in Q2 2023?".

## The technique

**Contextual Retrieval** fixes this at indexing time. For each chunk, a language model is shown the whole document and the chunk, and asked for a short context that situates the chunk within the document. Anthropic says this context is usually 50-100 tokens. You **prepend** it to the chunk, then:

- embed the contextualized chunk (**contextual embeddings**), and
- build the keyword index from it as well (**contextual BM25**).

```text
before: "The company's revenue grew by 3% over the previous quarter."
after:  "This chunk is from an SEC filing on ACME corp's performance in
         Q2 2023; the previous quarter's revenue was $314 million.
         The company's revenue grew by 3% over the previous quarter."
```

Nothing changes at query time except that the search matches against richer text, which is why it combines naturally with hybrid search and reranking.

## What Anthropic reported

Using 1 minus recall@20 as the metric (the share of relevant documents missing from the top 20 chunks), averaged over the knowledge domains they tested (with the best-performing embedding model of those they tried), Anthropic reported failure rates falling from 5.7% to 3.7% with contextual embeddings (a 35% reduction), to 2.9% with contextual embeddings plus contextual BM25 (49%), and to 1.9% when a reranking step was added (67%). These are one team's numbers on their datasets and models, so measure on your own data. They also reported that generic document summaries added to chunks gave only very limited gains.

## Cost and practicalities

- Generating context means **one model call per chunk**, and every call needs the document. Anthropic describes using prompt caching so the document is loaded once and reused across its chunks; check your provider's current pricing and caching rules.
- A tailored contextualizer prompt (for example, including a glossary of terms defined elsewhere) may do better than a generic one.
- Chunk boundaries still matter, and Anthropic suggests that when you pass contextualized chunks to the answering model, distinguishing what is context from what is the chunk may help. Their advice: always run evals.

## Common mistake

Treating context as a summary of the whole document. It should be *chunk-specific*: what the reader needs to know to understand this passage on its own (who, which period, which section). Generic summaries are what Anthropic found to help little.
