---
id: hyde
world: rag
title: HyDE
prerequisites: [query-rewriting]
difficulty: advanced
lab: hyde-lab
sources:
  - {title: "Gao et al.: Precise Zero-Shot Dense Retrieval without Relevance Labels (HyDE, arXiv 2212.10496, abstract)", url: "https://arxiv.org/abs/2212.10496"}
  - {title: "Gao et al.: Precise Zero-Shot Dense Retrieval without Relevance Labels (HyDE, full text)", url: "https://arxiv.org/html/2212.10496v1"}
  - {title: "LlamaIndex docs: Query transformations (HyDE)", url: "https://developers.llamaindex.ai/python/framework/optimizing/advanced_retrieval/query_transformations/"}
last_verified: 2026-12-28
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
  - id: q-hyde-4
    type: fill_blank
    prompt: "When HyDE generates several hypothetical documents, it combines their embedding vectors by taking the ___."
    accepted: [average, mean, "average of them", "mean of them", "the average", "the mean"]
---
## What it is

**HyDE** stands for **Hypothetical Document Embeddings**. It is a way to build the search vector for a question. Instead of embedding the question, you ask a language model to write a short *imaginary* document that answers it, embed **that**, and search with the result.

Key terms:

- **Embedding:** a list of numbers (a **vector**) that represents the meaning of a text.
- **Dense retrieval:** finding documents whose vectors score highest against the query vector, often with the **inner product** (multiply matching numbers, then add).
- **Relevance labels:** human judgments of which documents answer which queries. Training a retriever normally needs lots of them.
- **Zero-shot:** working without any such task-specific training data.

The method comes from Gao, Ma, Lin and Callan (arXiv 2212.10496, December 2022).

## Why it matters

A standard dense retriever has to put queries and documents into one vector space where a high inner product means "relevant". Learning that needs relevance labels. The paper's idea is to avoid learning that step.

HyDE splits retrieval into two jobs. A **generative** language model writes an example of what a relevant document looks like. A **document encoder** (trained only to compare documents with documents) embeds that example and finds real neighbours. The authors describe this as offloading relevance modelling to the language model.

The practical hope: a short question and a long answer passage are written differently, while a made-up answer looks like a passage, so its vector lands closer to real passages.

## When to use it

Reach for HyDE when:

- your **recall** is poor because questions and passages are phrased differently, and you lack labelled data to fine-tune a retriever;
- you can afford an extra model call before each search.

Be cautious or skip it when:

- the query is **ambiguous**. The paper assumes the query is unambiguous and leaves ambiguous queries to future work;
- the need is an **exact keyword or identifier**. The paper evaluates semantic retrieval tasks, not exact-identifier lookups, so keyword or hybrid search is the safer tool there (our judgment);
- latency is tight, or you already use a retriever tuned for your data. The authors call HyDE with a fine-tuned encoder "not the intended usage".

## How it works

```text
question -> LLM writes N hypothetical documents -> embed each
         -> average the vectors -> inner product against real chunk vectors
         -> top real chunks -> answer from those chunks
```

1. **Generate.** Prompt an instruction-following model with something like "write a paragraph that answers the question". The paper samples several documents at a non-zero temperature, so they differ from one another.
2. **Encode.** Embed each document with the **same document encoder** that embedded your corpus.
3. **Average.** The query vector is the mean of those N vectors. Written out: `(v1 + v2 + ... + vN) / N`.
4. **Search.** Score every real chunk vector against that average and return the top results.
5. **Answer.** Hand the real chunks to the answering step. The imaginary document is discarded.

The paper's argument for step 2 is that the encoder works like a lossy compressor: it keeps the gist of the passage and tends to drop the invented specifics. That is a claim from the authors, not a guarantee, so test it.

## Types and variants

| Variant | Vector used for the search | Trade-off |
|---|---|---|
| Single hypothetical document | One generated document's vector | Cheapest; one unlucky generation can steer the search wrong |
| Average of N documents | Mean of N sampled vectors | More model output per search; smooths out one-off mistakes |
| Average plus the query | Mean of N document vectors and the query's own vector, so `1/(N+1)` each | The real question keeps a say; its mismatch with passages still pulls the vector |

The paper describes both of the averaged forms. LlamaIndex shows a `HyDEQueryTransform`, used through a `TransformQueryEngine` that wraps an existing query engine, with an `include_original` option so the original query can be part of the lookup.

Related ideas: ordinary query rewriting (the previous lesson) produces another **question**, while HyDE produces a **document** to be embedded.

## Worked example

These numbers are made up (2-dimensional vectors) to show the mechanics. Question vector `q = [0.3, 0.5]`. Two hypothetical documents were embedded as `[0.8, 0.2]` and `[0.9, 0.0]`. Three real chunks have vectors `d1 = [0.9, 0.1]`, `d2 = [0.1, 0.9]`, `d3 = [0.7, 0.7]`. Suppose `d1` is the chunk that truly answers the question.

| Query vector | d1 | d2 | d3 | Ranking |
|---|---|---|---|---|
| Question `[0.3, 0.5]` | 0.32 | 0.48 | 0.56 | d3, d2, d1 |
| HyDE average `[0.85, 0.1]` | 0.775 | 0.175 | 0.665 | d1, d3, d2 |
| HyDE average plus query `[0.667, 0.233]` | 0.623 | 0.277 | 0.630 | d3, d1, d2 |

The scores are inner products I recomputed with a short script. With the raw question the right chunk comes last. With the averaged hypothetical documents it comes first.

The third row is a warning, not a verdict: adding the question vector pulls the query back toward the question's own region and `d3` edges ahead by a hair. Whether including the query helps is something to measure on your data.

## Common mistakes

- **Treating the fake document as the answer.** It is only a search probe. It can be wrong. Answer from the real retrieved chunks and cite them.
- **Embedding with the wrong model.** The generated document must be embedded by the same model that indexed the corpus, or the vectors are not comparable.
- **Using it on vague, multi-meaning queries.** One sampled document commits to one interpretation.
- **Expecting the paper's gains everywhere.** The authors report that HyDE clearly beat the unsupervised retriever Contriever and was competitive with fine-tuned retrievers on tasks such as web search, but also that a fine-tuned retriever stayed ahead on some datasets. They also found that larger generator models brought larger gains, and that weaker ones could slightly hurt a fine-tuned retriever. Results depend on both models, so run your own check, for example with recall@k.
- **Forgetting the cost.** Every search now includes at least one model generation.

## Key takeaways

- HyDE searches with the embedding of a model-written hypothetical answer, not of the question.
- Several generated documents are averaged into one query vector, optionally with the query's own vector.
- The hypothetical text may contain errors. It only locates real documents, and the answer must come from the real ones.
- It helps most when you have no labelled data and the question and passages look different. It adds latency, assumes an unambiguous query, and must be tested against the plain query.
