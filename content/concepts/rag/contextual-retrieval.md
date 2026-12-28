---
id: contextual-retrieval
world: rag
title: Contextual Retrieval
prerequisites: [chunking-strategies, hybrid-search]
difficulty: advanced
lab: contextual-retrieval-lab
sources:
  - {title: "Anthropic: Introducing Contextual Retrieval", url: "https://www.anthropic.com/research/contextual-retrieval"}
last_verified: 2026-12-27
questions:
  - id: q-contextual-retrieval-1
    type: multiple_choice
    prompt: "What does Contextual Retrieval add to each chunk?"
    options:
      - "A summary of the entire document appended to the user's question"
      - "A short, model-written note situating the chunk within its whole document, prepended before indexing"
      - "The embeddings of neighbouring chunks"
      - "A list of keywords that replaces the chunk's text"
    correct: 1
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
  - id: q-contextual-retrieval-5
    type: multiple_choice
    prompt: "Which context would help most for the chunk \"Revenue grew by 3% over the previous quarter.\"?"
    options:
      - "A one-paragraph summary of the whole filing, identical for every chunk"
      - "The words \"financial report\" added to every chunk in the collection"
      - "The first sentence of the next chunk"
      - "A note saying which company and period this chunk is about"
    correct: 3
---
## What it is

Retrieval-augmented generation (**RAG**) splits documents into **chunks**, finds the chunks that best match a question, and gives them to a language model as evidence. Splitting has a side effect: a chunk is cut out of its document, so it can lose facts that were stated somewhere else, such as which company, which quarter or which product it is about.

**Contextual Retrieval**, described by Anthropic, repairs this at indexing time. A language model reads the whole document and one chunk, and writes a short, **chunk-specific context** that situates the chunk in the document. That context is **prepended** to the chunk before the chunk is embedded and before the keyword index is built.

Two terms to know:

- An **embedding** is a list of numbers that represents the meaning of a text, so similar texts can be found by comparing vectors.
- **BM25** is a keyword ranking function: it scores chunks by exact word matches, adjusted for word rarity and chunk length. The two halves of the technique are called **contextual embeddings** and **contextual BM25**.

## Why it matters

Anthropic's example is a chunk reading *"The company's revenue grew by 3% over the previous quarter."* A user asks about ACME Corp's revenue growth in Q2 2023. The chunk names neither the company nor the period, so a keyword search has nothing to match, a vector search may rank it behind chunks from other companies, and even if it is retrieved the model cannot tell whose revenue it describes.

Chunking creates this problem and chunks are small on purpose, so you cannot simply make them huge. The fix is to put the missing context back into the text that gets indexed.

## When to use it

Reach for it when:

- chunks refer to things implicitly ("the company", "this section", "it"), as in filings, contracts, manuals, long reports and code;
- you measured retrieval misses (for example with recall@k) and better chunk boundaries or hybrid search did not close the gap;
- you can afford one language-model call per chunk when indexing, and can re-run it when documents change.

You can skip it when each chunk already stands alone (short FAQ entries), or when the whole knowledge base is small enough to place in the prompt. Anthropic points out that in that case you may not need RAG at all, and that prompt caching can make a long prompt cheaper. Check your provider's current limits and pricing rather than trusting a number from a lesson.

## How it works

Indexing:

1. Split each document into chunks as usual.
2. For each chunk, send the language model the **whole document** and the chunk. Anthropic's prompt asks for a short, succinct context that situates the chunk in the overall document to improve search retrieval, and for nothing else.
3. Prepend the answer to the chunk. Anthropic says it is usually 50 to 100 tokens.
4. Embed the contextualized chunk, and build the BM25 index from the same contextualized text.

Querying does not change: the question is matched against the richer text, and the usual steps (rank fusion, reranking, passing the top chunks to the model) follow.

The expensive part is step 2, because every call includes the document. Anthropic describes **prompt caching**: the document is loaded into the cache once and reused for all its chunks, which lowers the cost.

## Types and variants

Anthropic measured stacked versions of the idea. Their metric was the **top-20 retrieval failure rate**, which is 1 minus recall@20: the share of relevant documents missing from the 20 retrieved chunks. Averages over their test domains:

| Pipeline | Failure rate | Reduction vs. baseline |
|---|---|---|
| Embeddings only | 5.7% | - |
| + contextual embeddings | 3.7% | 35% |
| + contextual embeddings and contextual BM25 | 2.9% | 49% |
| + a reranker on top | 1.9% | 67% |

These are one team's datasets, embedding choices and reranker, so measure on your own data. Other ways of adding context are different techniques, not variants of this one: Anthropic reports that generic document summaries added to chunks gave very limited gains, and that summary-based indexing performed poorly in their evaluation. A **tailored contextualizer prompt** (for example one that includes a glossary of terms defined in other documents) may beat the generic prompt.

## Worked example

The lab simulates the idea with three toy chunks and a simple word-overlap search (not BM25, and the contexts are written by hand):

| id | Chunk text | Hand-written context |
|---|---|---|
| b1 | Revenue fell by 2% over the previous quarter. | From the Birch Ltd filing for Q2 2023. |
| a1 | Revenue grew by 3% over the previous quarter. | From the Acme Corp filing for Q2 2023. |
| a2 | Headcount grew by 40 people. | From the Acme Corp filing for Q2 2023. |

Search for `acme revenue previous quarter`, scoring each chunk by how many distinct query words it contains:

| Chunk | Score without context | Score with context |
|---|---|---|
| b1 | 3 | 3 |
| a1 | 3 | 4 |
| a2 | 0 | 1 |

Without context, b1 and a1 tie, so the Birch chunk can come first, and a search for just `acme corp` finds nothing. With context, a1 ranks first. Notice the side effect: a2 now matches too, on the single word `acme`. Context improves recall but adds weakly relevant candidates, which is one reason a reranker follows.

## Common mistakes

- **Adding a generic summary.** The context must be specific to the chunk: who, which period, which section. The same paragraph on every chunk adds little.
- **Treating the reported numbers as a promise.** They are averages from one experiment. Always run evals on your own questions.
- **Blurring context and chunk when answering.** Anthropic suggests that when you pass contextualized chunks to the answering model, distinguishing the context from the chunk itself may help.
- **Forgetting that context ages.** The context was written from the document as it was; if the document changes, regenerate it.
- **Ignoring chunk boundaries and chunk counts.** Chunk size, overlap and how many chunks you pass to the model still matter; Anthropic found that passing 20 beat 5 or 10 in their tests, which you should re-check for your case.

## Key takeaways

- Contextual Retrieval prepends a short, chunk-specific context, written by a language model from the whole document, to each chunk before embedding and before building the BM25 index.
- It targets chunks that lose meaning when cut out of their document; query-time code stays the same.
- Anthropic reported failure-rate reductions of 35%, 49% and 67% as contextual embeddings, contextual BM25 and reranking were stacked; verify on your own data.
- The cost is one model call per chunk at indexing time, reduced by prompt caching of the document.
