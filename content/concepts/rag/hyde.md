---
id: hyde
world: rag
title: HyDE
prerequisites: [query-rewriting]
difficulty: advanced
lab: null
sources:
  - {title: "Gao et al.: Precise Zero-Shot Dense Retrieval without Relevance Labels (HyDE, arXiv 2212.10496)", url: "https://arxiv.org/abs/2212.10496"}
  - {title: "LlamaIndex docs: Query transformations (HyDE)", url: "https://developers.llamaindex.ai/python/framework/optimizing/advanced_retrieval/query_transformations/"}
last_verified: 2026-12-25
questions:
  - id: q-hyde-1
    type: multiple_choice
    prompt: "In HyDE, which text is embedded and used to search the corpus?"
    options:
      - "The user's question, unchanged"
      - "A hypothetical answer document written by a language model"
      - "The final answer shown to the user"
      - "The titles of all documents in the corpus"
    correct: 1
  - id: q-hyde-2
    type: ordering
    prompt: "Order the HyDE retrieval steps."
    items:
      - "Ask a language model to write a document that answers the question"
      - "Embed that hypothetical document with the embedding model"
      - "Search the corpus for real chunks nearest that vector"
      - "Pass the real retrieved chunks to the answering step"
  - id: q-hyde-3
    type: multiple_choice
    prompt: "The hypothetical document may contain invented details. Why is that acceptable in HyDE?"
    options:
      - "The invented details are shown to the user as citations"
      - "Language models cannot make mistakes when writing short documents"
      - "It is only used to locate similar real documents, and the real retrieved text is what gets used for the answer"
      - "The invented document replaces the corpus after the first query"
    correct: 2
---
**HyDE** (Hypothetical Document Embeddings) is a query-transformation trick from a 2022 paper by Gao, Ma, Lin and Callan. Instead of embedding the *question*, you ask a language model to write a short *fake answer*, and embed *that*.

## Why it works

A question ("why does my pod keep restarting?") and its answer in your docs ("a container that exceeds its memory limit is killed and restarted...") are written in different styles. An embedding of the question may sit some distance from the embeddings of the passages that answer it. A hypothetical answer looks much more like a real passage, so its embedding lands closer to the real ones. The paper describes the generated document as capturing relevance patterns while being unreal and possibly containing false details; the embedding step then identifies a neighbourhood in the corpus, where similar *real* documents are retrieved. The authors argue that the encoder's compression filters out much of the invented detail.

## How it works

```text
question -> LLM writes hypothetical answer -> embed it
         -> nearest real chunks in the vector index -> answer from those chunks
```

1. Prompt a model: "Write a short passage that answers this question."
2. Embed the passage with the same embedding model that indexed your chunks.
3. Run the usual vector search. The hypothetical text is **never shown** or treated as evidence.

The paper can also average the embeddings of several sampled documents, and optionally include the query itself. Frameworks such as LlamaIndex ship a HyDE query transform you can wrap around an existing query engine, with an option to include the original query.

## What the paper reports

The authors report that HyDE significantly outperformed an unsupervised dense retriever (Contriever) and was comparable to fine-tuned retrievers on tasks such as web search, question answering and fact verification, with no relevance labels needed. Treat that as a result on their benchmarks and models; test on your own data.

## Trade-offs and mistakes

- **Extra model call** before every search: more latency and cost.
- **Wrong guesses:** if the model knows nothing about your niche domain, the fake answer can point the wrong way. The paper assumes the query is unambiguous and leaves ambiguous queries for future work.
- **Mistaking it for the answer.** The hypothetical document only steers retrieval. Always answer from the retrieved chunks, and cite those.
- **Not comparing to the baseline.** Check recall@k with and without HyDE, and consider keeping the original query as well.
