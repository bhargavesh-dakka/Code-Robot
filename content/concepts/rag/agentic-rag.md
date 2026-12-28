---
id: agentic-rag
world: rag
title: Agentic RAG
prerequisites: [reranking, query-rewriting]
difficulty: advanced
lab: agentic-rag-lab
sources:
  - {title: "LangChain docs: Retrieval (2-step, agentic and hybrid RAG)", url: "https://docs.langchain.com/oss/python/deepagents/retrieval"}
  - {title: "LangChain docs: Improve retrieval quality", url: "https://docs.langchain.com/oss/python/langchain/retrieval-optimization.md"}
last_verified: 2026-12-28
questions:
  - id: q-agentic-rag-1
    type: multiple_choice
    prompt: "What mainly distinguishes agentic RAG from a classic 2-step RAG pipeline?"
    options:
      - "It uses a bigger embedding model"
      - "It stores chunks in a graph instead of a vector index"
      - "A language-model agent decides whether, when and how to retrieve, possibly several times"
      - "It skips the generation step"
    correct: 2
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
## What it is

**Retrieval-augmented generation (RAG)** gives a language model relevant text fetched at question time. In **classic ("2-step") RAG**, the pipeline always retrieves once and then generates an answer.

**Agentic RAG** hands the decisions to an **agent**: a language model that can call **tools** and reason step by step. Retrieval becomes one such tool, for example a vector search, a web API or a database query. LangChain's documentation says this tool access is the only requirement. The agent decides *whether* to retrieve, *what* to search for, whether the results are *enough*, and *when* to stop.

## Why it matters

A fixed pipeline does one lookup per question, which fails in several common situations:

- **Several lookups needed:** "compare the refund rules in the 2023 and 2024 handbooks" needs one search per year.
- **Several sources:** product docs in one index, tickets in a database.
- **No lookup needed:** "what does RAG stand for?" wastes a search.
- **A bad first result:** the search returned nothing useful and a retry with different words would work.

An agent can write one query per sub-question, pick the right source, and try again when results look wrong.

## When to use it

Use agentic RAG when your evaluation shows questions that a single retrieval cannot answer, when you have several knowledge sources, or when queries are ambiguous. Skip it when every question needs exactly one lookup, as in a FAQ bot. LangChain's comparison lists the 2-step pipeline as high control, fast and predictable, with FAQs and documentation bots as example uses.

## How it works

```text
question -> agent: need outside information?
   no  -> answer directly
   yes -> call search tool(query) -> chunks
          enough to answer?
             no  -> write a new query, search again (until a step limit)
             yes -> answer, citing the chunks
```

1. The agent reads the question and decides whether it needs outside information.
2. It calls the retrieval tool with a query it wrote itself. LangChain notes that an agent already rewrites queries to some degree, because it chooses what to search for.
3. It reads the returned chunks and judges whether they are sufficient.
4. It either searches again with a better query or writes the answer.

The retrieval tool is still a normal retriever. Everything from earlier lessons applies inside it: metadata filters, hybrid search, a reranker. LangChain's retrieval guide describes a common pipeline as filter to the right scope, retrieve broadly with hybrid search, then rerank to a small set.

## Types and variants

LangChain's docs compare three architectures:

| Architecture | Who controls retrieval | Control | Latency |
|---|---|---|---|
| 2-step RAG | The pipeline: always retrieve, then generate | High | Fast, predictable |
| Agentic RAG | The agent decides when and how to retrieve | Lower | Variable |
| Hybrid | A pipeline with validation checkpoints: query enhancement, retrieval validation, answer validation, with retries | Medium | Variable |

The hybrid pattern is a middle path. It keeps more structure than a free-running agent, but can refine the query and retrieve again if the results are not relevant or sufficient, and can regenerate the answer if a check fails.

## Worked example

Question: "Compare the refund window in the 2023 and 2024 handbooks." The numbers below are **illustrative**.

| Step | Agent action | Result |
|---|---|---|
| 1 | Decides it needs outside information | none yet |
| 2 | `search("refund window 2023 handbook")` | a chunk saying 14 days |
| 3 | Judges: only one year covered | needs more |
| 4 | `search("refund window 2024 handbook")` | a chunk saying 30 days |
| 5 | Judges: both years covered | enough |
| 6 | Writes the comparison, citing both chunks | answer |

That is two retrieval calls plus the model calls that plan and answer. A 2-step pipeline would have made one search, probably mixing both years into one result list.

Now suppose the 2024 handbook is not in the knowledge base. With a step limit of 3, the agent searches for 2024 until the limit and then says it could not find that year, instead of looping forever or inventing an answer. The lab in this lesson has you write exactly that controller loop.

## Common mistakes

- **Using an agent where a pipeline would do.** Extra flexibility costs extra model calls, variable latency and lower predictability.
- **No step limit.** An agent can keep searching for something that is not there. Cap the number of steps and decide what the agent should say when it hits the cap.
- **Hidden behaviour.** Log every query and every result, or you cannot debug why an answer is wrong.
- **Weak retrieval inside the tool.** The agent can only reason about what the tool returns. Quality still comes from chunking, hybrid search and reranking.
- **Trusting citations without checking them.** Validate the cited ids in code.

## Key takeaways

- Agentic RAG makes retrieval a tool that an agent may call zero, one or many times.
- It helps with multi-part questions, several sources and bad first searches, at the price of lower predictability and variable latency.
- The hybrid pattern keeps fixed checkpoints for query enhancement, retrieval validation and answer validation.
- Always cap the loop, log it, and keep the retrieval tool itself strong.
