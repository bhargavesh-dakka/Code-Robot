---
id: graphrag
world: rag
title: GraphRAG
prerequisites: [hybrid-search]
difficulty: advanced
lab: null
sources:
  - {title: "Edge et al.: From Local to Global, a Graph RAG Approach to Query-Focused Summarization (arXiv 2404.16130)", url: "https://arxiv.org/abs/2404.16130"}
  - {title: "Microsoft GraphRAG docs: Welcome", url: "https://microsoft.github.io/graphrag/"}
  - {title: "Microsoft GraphRAG docs: Query engine overview", url: "https://microsoft.github.io/graphrag/query/overview/"}
last_verified: 2026-12-25
questions:
  - id: q-graphrag-1
    type: multiple_choice
    prompt: "Which question is the best fit for GraphRAG's global search over community summaries?"
    options:
      - "What is the refund window in the 2024 returns policy?"
      - "Which file defines the function parse_invoice?"
      - "What are the main themes across this whole collection of reports?"
      - "What does error code TS-999 mean?"
    correct: 2
  - id: q-graphrag-2
    type: ordering
    prompt: "Order the GraphRAG indexing steps."
    items:
      - "Split the corpus into text units"
      - "Extract entities, relationships and claims from the text units with a language model"
      - "Cluster the resulting graph into a hierarchy of communities"
      - "Generate summaries for each community"
  - id: q-graphrag-3
    type: match_pairs
    prompt: "Match each GraphRAG query mode to what it is for."
    pairs:
      - ["Global search", "Whole-corpus questions, answered from community summaries"]
      - ["Local search", "Questions about specific entities, fanning out to their neighbours"]
      - ["Basic search", "Plain top-k vector search, as in baseline RAG"]
---
Ordinary ("baseline") RAG finds the few chunks closest to a question. That works for lookups. It struggles with two kinds of question, according to the GraphRAG docs: ones that need you to *connect the dots* across scattered pieces of information, and ones that need a *holistic* view of a large collection, such as "What are the main themes in this dataset?". The GraphRAG paper points out that the second kind is really a **query-focused summarization** task, not a retrieval one, because no handful of chunks contains the answer.

## How GraphRAG works

**GraphRAG**, from Microsoft Research, adds a structured index built by a language model:

1. Split the corpus into **text units**, which also give fine-grained references back to the source.
2. Use a language model to extract **entities** (people, places, organizations), their **relationships**, and key claims, forming a **knowledge graph**.
3. Cluster the graph hierarchically into **communities** of closely related entities (the docs mention the Leiden technique).
4. Pre-generate a **summary for each community**, bottom-up.

At query time the system picks a mode:

- **Global search** answers whole-corpus questions from the community summaries in a map-reduce style: each summary yields a partial response, and the partial responses are then combined into one answer. The docs call it resource-intensive.
- **Local search** answers questions about specific entities by fanning out to neighbouring entities and related text chunks.
- **DRIFT search** is a local-style search that also uses community information.
- **Basic search** is ordinary top-*k* vector search, kept for questions that baseline RAG already answers well.

## What the authors report

For global sensemaking questions over datasets of around a million tokens, the paper reports substantial improvements over a conventional RAG baseline in the **comprehensiveness and diversity** of answers. That is a claim about this class of question, not about every RAG workload.

## Trade-offs

- **Indexing cost:** building the graph and summaries uses a language model across your whole corpus, and the index has to be kept in step with your data. Check the current docs for update options and costs.
- **Complexity:** more moving parts to tune; the docs recommend prompt tuning on your own data.
- **Not always needed:** if your questions are mostly lookups ("what is X's limit?"), hybrid search plus reranking is simpler and often enough. GraphRAG itself includes a basic-search mode for queries best answered by baseline RAG.

## Common mistake

Adopting GraphRAG for a problem that is really a retrieval-quality problem. Check recall@k and chunking first; reach for a graph when your users ask corpus-wide or multi-hop questions that top-*k* chunks cannot answer.
