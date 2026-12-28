---
id: query-rewriting
world: rag
title: Query Rewriting
prerequisites: [vector-databases]
difficulty: intermediate
lab: query-rewriting-lab
sources:
  - {title: "LangChain docs: Improve retrieval quality (transform the query)", url: "https://docs.langchain.com/oss/python/langchain/retrieval-optimization.md"}
  - {title: "LangChain reference: ConversationalRetrievalChain (standalone question)", url: "https://reference.langchain.com/python/langchain-classic/chains/conversational_retrieval/base/ConversationalRetrievalChain"}
  - {title: "LlamaIndex docs: Query transformations", url: "https://developers.llamaindex.ai/python/framework/optimizing/advanced_retrieval/query_transformations/"}
last_verified: 2026-12-28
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
      - "Rewritten queries can no longer be embedded"
      - "Rewriting makes the vector index slower to build"
      - "The rewrite can drop exact identifiers or error codes that the user typed"
      - "Rewriting removes the need to chunk documents"
    correct: 2
  - id: q-query-rewriting-4
    type: ordering
    prompt: "Order the steps of a chat RAG turn that uses a standalone-question rewrite."
    items:
      - "Give a model the chat history and the latest message"
      - "The model writes a standalone question"
      - "The retriever searches with the standalone question"
      - "The retrieved chunks go to the answering model"
---
## What it is

A user's question is rarely the best possible search query. It may be vague ("how does that work?"), conversational ("and for contractors?"), or pack several needs into one sentence.

**Query rewriting**, also called **query transformation**, converts the raw question into one or more queries that retrieve better. It runs **before** the search. Usually a language model does the rewriting.

Key terms:

- **Retrieval:** finding the chunks of your documents most likely to help answer a question.
- **Standalone question:** a question that can be understood without the chat history.
- **Recall:** whether the relevant chunks show up in the results at all (the *recall@k* lesson measures it).

## Why it matters

Vector search compares the embedding of the query with the embeddings of stored chunks. If the query only makes sense given earlier turns, its embedding carries little meaning and lands in the wrong place.

LangChain's docs name the symptom: relevant documents are missed when they are phrased differently from the question. Its guide lists transforming the query as the fix, because a user question "is not always a good search query".

The chat case is the classic one. LangChain's reference (for a class that is now deprecated, though its description of the idea still applies) notes that searching with only the newest message may lack context, while sending the whole conversation can add distracting text. A standalone question avoids both problems.

## When to use it

Reach for rewriting when:

- the app is **conversational** and follow-ups depend on earlier turns;
- users write **short or vague** questions, or ask several things at once;
- you saw retrieval **miss** chunks that exist in the corpus but use different wording.

You can often skip it when questions are already clear and self-contained. Also note that an agent that chooses its own search calls already rewrites to some degree. LangChain says query transformation helps most when you retrieve once per turn, as in a fixed two-step chain, or when one search misses documents.

## How it works

Two common shapes:

1. **Condense, then search.** Give a model the chat history plus the latest message and ask for a standalone question. Retrieve with that question. LangChain's example instructs the model not to answer, only to reformulate, and to return the question unchanged if it needs no help.
2. **Expand, search each, merge.** Ask a model for one to three focused queries. Search with every one of them, then combine the lists and remove duplicate chunks.

```text
history: "What is our parental-leave policy?" ... "and for contractors?"
rewrite: "Parental-leave policy for contractors"
```

The standalone question is for **retrieval only**. The answering step can still receive the user's real words and the history. LangChain's reference says the final model gets either the new question (the default) or the original question plus history, depending on settings.

## Types and variants

| Technique | What it does | Typical cost |
|---|---|---|
| Standalone rewrite | Folds chat history into one self-contained query | One model call |
| Multi-query expansion | Several variants, one search each, merge and deduplicate | One model call, several searches |
| Decomposition | Splits a complex question into sub-questions | One or more calls |
| Query-to-document | Searches with a generated hypothetical answer (see the HyDE lesson) | One model call |

LlamaIndex distinguishes **single-step** transformations, run once before the query hits the index, from **multi-step** ones. In multi-step mode the query is transformed and run, the response comes back, and follow-up questions are generated using earlier responses, until the question is satisfied.

All of them trade extra latency and model cost for better recall. Each extra query is another search too.

## Worked example

Illustrative data. The relevant chunks for the contractor question are `c4` and `c5`. We take the top three results.

| Query sent to the index | Top 3 chunk ids | Relevant found | recall@3 |
|---|---|---|---|
| "and for contractors?" (raw) | c9, c2, c7 | 0 of 2 | 0 |
| "Parental-leave policy for contractors" | c4, c5, c1 | 2 of 2 | 1.0 |

Now suppose a model expands the question into three variants and each search returns three ids:

```text
A: [c4, c5, c1]
B: [c5, c8, c4]
C: [c4, c2, c6]
merged, first occurrence kept: [c4, c5, c1, c8, c2, c6]
```

Nine results shrink to six unique chunks (checked by running the merge). The order is the order in which each id was first met.

One merged list can get long, so cap it to fit your prompt budget. A strict cap also forces you to decide which query's results come first. Putting the user's **original** query first is a sensible default (our suggestion).

## Common mistakes

- **Losing exact details.** A rewrite can paraphrase away a product code, an error string or a name. LangChain notes that semantic search can miss exact codes and rare keywords, so a rewrite that removes them hurts twice. A practical safeguard (our suggestion, not a quoted rule) is to keep the original query among those you search.
- **Rewriting everything.** If the question is already clear, an extra model call only adds latency. The LangChain reference's prompt shows the right behaviour: return it unchanged.
- **Letting the rewrite answer.** The condense step should reformulate, not answer. Answers belong to the generation step, based on retrieved text.
- **Not merging carefully.** Several searches return overlapping chunks. Without deduplication the same text fills your context several times.
- **Skipping measurement.** LangChain advises measuring each change against a fixed dataset so you keep only what helps. Compare retrieval metrics with and without the rewrite on your own questions.

## Key takeaways

- Query rewriting changes the question **before** retrieval so the search finds better chunks.
- The main forms are standalone rewrite, multi-query expansion, decomposition and query-to-document transforms such as HyDE.
- Merge results from several queries and remove duplicates.
- A rewrite can drop exact details and always costs extra latency, so keep the original query in play and measure whether it helps.
