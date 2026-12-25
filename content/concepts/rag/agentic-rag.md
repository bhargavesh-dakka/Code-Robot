---
id: agentic-rag
world: rag
title: Agentic RAG
prerequisites: [reranking, query-rewriting]
difficulty: advanced
lab: null
sources:
  - {title: "LangChain docs: Retrieval (2-step, agentic and hybrid RAG)", url: "https://docs.langchain.com/oss/python/deepagents/retrieval"}
  - {title: "LangChain docs: Improve retrieval quality", url: "https://docs.langchain.com/oss/python/langchain/retrieval-optimization.md"}
last_verified: 2026-12-25
questions:
  - id: q-agentic-rag-1
    type: multiple_choice
    prompt: "What mainly distinguishes agentic RAG from a classic 2-step RAG pipeline?"
    options:
      - "It uses a bigger embedding model"
      - "A language-model agent decides whether, when and how to retrieve, possibly several times"
      - "It stores chunks in a graph instead of a vector index"
      - "It skips the generation step"
    correct: 1
  - id: q-agentic-rag-2
    type: ordering
    prompt: "Order one pass of an agentic RAG loop that ends with an answer."
    items:
      - "The agent reads the question and decides it needs outside information"
      - "The agent calls a retrieval tool with a query it wrote"
      - "The agent judges whether the returned chunks are enough to answer"
      - "The agent writes the final answer from the evidence"
  - id: q-agentic-rag-3
    type: multiple_choice
    prompt: "Which is a real cost of giving an agent control over retrieval?"
    options:
      - "The retriever can no longer be reranked"
      - "Chunks can no longer carry metadata"
      - "The number of model calls and the latency vary from question to question"
      - "The knowledge base must be rebuilt for every query"
    correct: 2
  - id: q-agentic-rag-4
    type: fill_blank
    prompt: "A simple safeguard for an agent that keeps searching is to put a hard ___ on the number of retrieval steps."
    accepted: ["cap", "limit", "maximum", "max"]
---
**Agentic RAG** lets a language-model *agent* run retrieval itself. In classic ("2-step") RAG the pipeline always retrieves once and then generates. In agentic RAG, retrieval is exposed to the agent as a **tool**, and the agent decides *whether* to call it, *what* to search for, and *when* it has enough. LangChain's docs describe the only requirement as giving the agent one or more tools that can fetch outside knowledge, such as a vector search, a web API or a database query.

## Why it matters

A fixed pipeline struggles with questions that need several lookups ("compare the refund policy in the 2023 and 2024 handbooks"), several sources (docs plus a ticket database), or no lookup at all ("what does RAG stand for?"). An agent can write one query per sub-question, pick the right source, and try again when the first results look off.

## How it works

```text
question -> agent: need outside info?
   no  -> answer
   yes -> search tool(query) -> chunks
          enough to answer? no -> rewrite query, search again
                            yes -> answer (with citations)
```

The tools you built earlier still do the heavy lifting: put **hybrid search and a reranker** inside the retrieval tool, and let the agent supply the rewritten queries (see query rewriting). LangChain's docs note that an agent already rewrites queries to some degree because it chooses what to search for.

## Trade-offs

LangChain's comparison lists 2-step RAG as high control and predictable, and agentic RAG as flexible but lower control with variable latency; their *hybrid* option adds fixed checkpoints such as query enhancement, retrieval validation and answer validation.

- **More model calls:** each loop iteration costs time and tokens, and the total differs per question.
- **Less predictability:** the agent may search too little, too much, or with a poor query.
- **Mitigations:** cap the number of steps, log every query and result, keep retrieval quality high inside the tool, and validate citations in code.

## Common mistake

Reaching for an agent when a 2-step pipeline would do. For a FAQ bot where every question needs exactly one lookup, the simple pipeline is faster, cheaper and easier to test. Move to an agent when your evaluation shows questions that one retrieval cannot answer.
