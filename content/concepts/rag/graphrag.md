---
id: graphrag
world: rag
title: GraphRAG
prerequisites: [hybrid-search]
difficulty: advanced
lab: graphrag-lab
sources:
  - {title: "Edge et al.: From Local to Global, a Graph RAG Approach to Query-Focused Summarization (arXiv 2404.16130)", url: "https://arxiv.org/abs/2404.16130"}
  - {title: "Edge et al. (HTML version of the paper)", url: "https://arxiv.org/html/2404.16130v2"}
  - {title: "Microsoft GraphRAG docs: Welcome", url: "https://microsoft.github.io/graphrag/"}
  - {title: "Microsoft GraphRAG docs: Query engine overview", url: "https://microsoft.github.io/graphrag/query/overview/"}
  - {title: "Microsoft GraphRAG docs: Local search", url: "https://microsoft.github.io/graphrag/query/local_search/"}
last_verified: 2026-12-27
questions:
  - id: q-graphrag-1
    type: multiple_choice
    prompt: "Which question is the best fit for GraphRAG's global search over community summaries?"
    options:
      - "What is the refund window in the 2024 returns policy?"
      - "Which file defines the function parse_invoice?"
      - "What does error code TS-999 mean?"
      - "What are the main themes across this whole collection of reports?"
    correct: 3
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
  - id: q-graphrag-4
    type: fill_blank
    prompt: "Microsoft's GraphRAG groups the entity graph into hierarchical communities using the ___ technique."
    accepted: ["Leiden", "Leiden clustering", "Leiden community detection", "Leiden algorithm"]
---
## What it is

Ordinary retrieval-augmented generation (RAG) turns text chunks into **embeddings** (lists of numbers that capture meaning) and retrieves the few chunks closest to a question. Microsoft's GraphRAG docs call this **baseline RAG** and say it struggles in two situations: when answering requires *connecting the dots* across scattered pieces of information, and when the question needs a *holistic* view of a large collection. The GraphRAG paper observes that a question such as "What are the main themes in the dataset?" is really **query-focused summarization** (writing a summary that answers a question), not retrieval, because no handful of chunks contains the answer.

**GraphRAG** adds a structured index. A language model reads the text and extracts a **knowledge graph**: **entities** (people, places, organizations) as nodes, and the **relationships** between them as edges. The graph is grouped into **communities** of closely related entities, and each community gets a written summary.

## Why it matters

Without a graph, a question about the whole corpus gets answered from whichever chunks happen to resemble the question words, so the answer reflects a few passages and not the collection. A question that needs a chain of facts ("who owns the company that employs Ada?") depends on every link in the chain being retrieved. A graph stores those links explicitly and lets you follow them.

## When to use it

GraphRAG fits when users ask:

- **global questions** about themes, trends or the overall picture of a large corpus;
- **multi-hop questions** that connect entities across documents;
- questions about a specific entity and everything around it.

It is often not worth it for plain lookups ("what is the refund window?"). Hybrid search plus reranking is simpler, and GraphRAG itself includes a **basic search** mode for questions that baseline RAG already answers well. Check recall@k and chunking first; add a graph when top-*k* chunks cannot answer what users ask.

## How it works

**Indexing**, according to the GraphRAG docs and paper:

1. Split the corpus into **text units**, which also give fine-grained references back to the source. The paper notes that longer chunks need fewer extraction calls but recall information at the start of the chunk less well.
2. Prompt a language model to extract entities, relationships and key **claims**. Repeated relationships become edge weights. The paper's analysis matches entity names by exact string, and notes that softer matching is possible.
3. Cluster the graph hierarchically with the **Leiden** technique: communities, then sub-communities inside them, until none can be split further.
4. Generate a **summary report for each community**, bottom-up, so higher levels build on lower ones.

**Query modes:**

- **Global search** answers whole-corpus questions from community summaries, map-reduce style. In the *map* step, batches of summaries each produce partial points with a helpfulness score; in the *reduce* step the best points are combined into the final answer. The docs call it resource-intensive and note that lower levels of the hierarchy give more thorough answers at more cost.
- **Local search** answers questions about specific entities. The question is matched to entities, then the system gathers their neighbours, relationships, related community reports and source text, and prioritizes them to fit one context window.
- **DRIFT search** is a local-style search that also brings in community information.
- **Basic search** is plain top-*k* vector search.

## Types and variants

| Mode | Best for | Built from |
|---|---|---|
| Global | "What are the main themes?" | Community summaries |
| Local | "What do we know about entity X?" | The entity, its neighbours and linked text |
| DRIFT | Entity questions that also need the wider picture | Local search plus community information |
| Basic | Simple lookups | Vector search over text units |

## Worked example

Take five extracted triples, written (entity, relation, entity):

```text
(Ada, works_at, Acme)   (Acme, acquired, Birch)   (Birch, located_in, Pune)
(Grace, works_at, Zenith)   (Zenith, partners_with, Orbit)
```

Treat the links as undirected. Starting from **Acme**:

- within 1 hop: Ada and Birch;
- within 2 hops: Ada, Birch and Pune.

So a question about Acme can reach Pune through Birch even if no single chunk mentions both. Splitting the graph into connected pieces gives two groups: {Acme, Ada, Birch, Pune} and {Grace, Orbit, Zenith}. In the lab you build exactly this.

This is a teaching simplification. Real GraphRAG has a language model extract the graph, keeps relationship descriptions, uses hierarchical Leiden clustering (which can split one connected graph into several denser communities, where plain connected components cannot), and ranks what it gathers.

## Common mistakes

- **Using GraphRAG for a retrieval-quality problem.** If recall@k is low because of poor chunking or missing hybrid search, fix that first.
- **Forgetting the cost.** The graph and summaries are built by a language model over your whole corpus, and need rebuilding or updating as data changes. Check the current docs for update options.
- **Trusting the graph blindly.** It is language-model output. The paper describes extraction as a form of abstractive summarization, so entries are written summaries rather than quotes, and the same entity can appear under several names when matching is by exact string. Spot-check it.
- **Skipping prompt tuning.** The docs advise tuning prompts to your data, since the defaults may not give the best results.
- **Overstating the evidence.** The paper reports substantial gains over a conventional RAG baseline in comprehensiveness and diversity of answers for global sensemaking questions over datasets of around a million tokens. That is a claim about this class of question, not every RAG workload.

## Key takeaways

- GraphRAG builds a language-model-extracted knowledge graph, clusters it into communities, and summarizes each community.
- Global search answers whole-corpus questions from community summaries; local search starts at entities and fans out to neighbours.
- It pays off for corpus-wide or multi-hop questions, and costs more to index than plain chunk retrieval.
- For simple lookups, plain RAG with hybrid search and reranking is usually enough.
