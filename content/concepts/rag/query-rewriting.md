---
id: query-rewriting
world: rag
title: Query Rewriting
prerequisites: [vector-databases]
difficulty: intermediate
lab: null
sources:
  - {title: "LangChain docs: Improve retrieval quality (transform the query)", url: "https://docs.langchain.com/oss/python/langchain/retrieval-optimization.md"}
  - {title: "LlamaIndex docs: Query transformations", url: "https://developers.llamaindex.ai/python/framework/optimizing/advanced_retrieval/query_transformations/"}
last_verified: 2026-12-25
questions:
  - id: q-query-rewriting-1
    type: multiple_choice
    prompt: "In a chat, the user's latest message is only \"and what about for contractors?\". Which rewrite helps retrieval most?"
    options:
      - "Embed the message exactly as typed"
      - "Rewrite it into a standalone question using the earlier turns, such as asking about contractors' leave policy"
      - "Remove every word except \"contractors\""
      - "Translate it into a different language"
    correct: 1
  - id: q-query-rewriting-2
    type: match_pairs
    prompt: "Match each query transformation to what it does."
    pairs:
      - ["Rewriting", "Turns a vague or conversational question into one focused search query"]
      - ["Multi-query expansion", "Generates several variants, searches each, then merges and deduplicates the results"]
      - ["Decomposition", "Splits a complex question into sub-questions that are answered separately"]
  - id: q-query-rewriting-3
    type: multiple_choice
    prompt: "Which risk is specific to rewriting queries with a language model?"
    options:
      - "The rewrite can drop exact identifiers or error codes that the user typed"
      - "Rewritten queries can no longer be embedded"
      - "Rewriting makes the vector index slower to build"
      - "Rewriting removes the need to chunk documents"
    correct: 0
---
A user's question is rarely the best possible search query. It may be vague ("how does that work?"), conversational ("and for contractors?"), or contain several separate needs in one sentence. **Query rewriting** (or *query transformation*) uses a language model to turn the raw question into one or more queries that retrieve better, *before* any search runs.

## Why it matters

Vector search compares the query's embedding with chunk embeddings. A message that depends on earlier chat turns has little meaning on its own, so its embedding lands in the wrong place. LangChain's docs list transforming the query as the fix when relevant documents are missed because they are phrased differently from the question.

## Common techniques

- **Standalone rewrite:** fold chat history into one self-contained question. "And for contractors?" becomes "What is the parental-leave policy for contractors?"
- **Multi-query expansion:** generate a few focused variants, search each, merge and deduplicate. LangChain's example asks for one to three queries and removes duplicate chunks afterwards.
- **Decomposition:** split a complex question into sub-questions answered one after another. LlamaIndex describes both single-step and multi-step versions; in multi-step mode, earlier answers can inform follow-up queries.
- **Query-to-document transforms:** for example HyDE, covered in its own lesson, which searches with a generated hypothetical answer instead of the question.

```text
history: "What is our parental-leave policy?" ... "and for contractors?"
rewrite:  "Parental-leave policy for contractors"
```

## Trade-offs

- **Extra latency and cost:** each rewrite is another model call before retrieval starts.
- **Drift and lost details:** a rewrite can paraphrase away exact names, codes or numbers that keyword search needs. A common safeguard is to search with the original query as well, merging results; some frameworks have an option for this.
- **An agent may already do it.** LangChain notes that an agent decides what to search for, so it rewrites to some degree. Rewriting matters most in fixed one-retrieval-per-turn pipelines.

## Common mistake

Adding rewriting because it sounds sophisticated. Measure first: run your labeled questions with and without the rewrite and compare retrieval metrics such as recall@k. Keep it only where it measurably helps.
