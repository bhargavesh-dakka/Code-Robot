---
id: parent-child-chunking
world: rag
title: Parent-Child Chunking
prerequisites: [chunking-strategies]
difficulty: advanced
lab: parent-child-chunking-lab
sources:
  - {title: "LangChain reference: ParentDocumentRetriever", url: "https://reference.langchain.com/python/langchain-classic/retrievers/parent_document_retriever/ParentDocumentRetriever"}
  - {title: "LangChain source: ParentDocumentRetriever", url: "https://raw.githubusercontent.com/langchain-ai/langchain/master/libs/langchain/langchain_classic/retrievers/parent_document_retriever.py"}
  - {title: "LangChain source: MultiVectorRetriever", url: "https://raw.githubusercontent.com/langchain-ai/langchain/master/libs/langchain/langchain_classic/retrievers/multi_vector.py"}
  - {title: "LlamaIndex docs: Recursive Retriever + Node References", url: "https://developers.llamaindex.ai/python/framework/integrations/retrievers/recursive_retriever_nodes/"}
last_verified: 2026-12-27
questions:
  - id: q-parent-child-chunking-1
    type: multiple_choice
    prompt: "In parent-child chunking, which pieces are embedded and searched, and which are sent to the model?"
    options:
      - "Parents are embedded; children are sent to the model"
      - "Both are embedded; only the shortest is sent"
      - "Neither is embedded; keyword search finds the parent directly"
      - "Children are embedded and searched; their larger parents are sent to the model"
    correct: 3
  - id: q-parent-child-chunking-2
    type: ordering
    prompt: "Order the parent-child retrieval flow."
    items:
      - "Split documents into larger parent chunks and split each parent into small children carrying the parent's id"
      - "Embed and index only the children"
      - "Search with the query and get the best-matching children"
      - "Look up each child's parent id and fetch those parents, removing duplicates"
      - "Send the parents to the model as context"
  - id: q-parent-child-chunking-3
    type: multiple_choice
    prompt: "Four of your top-5 matching children share the same parent section. What should the retriever do?"
    options:
      - "Send that parent four times so it counts more"
      - "Return that parent once, so the context is not wasted on repeats"
      - "Drop the parent because duplicates signal an error"
      - "Re-embed the parent and search again"
    correct: 1
  - id: q-parent-child-chunking-4
    type: fill_blank
    prompt: "Every child chunk stores the ___ of the parent it came from, so the retriever can fetch the parent after the search."
    accepted: ["id", "parent id", "identifier", "parent identifier", "ids"]
---
## What it is

When you build a retrieval-augmented generation (**RAG**) system you cut documents into **chunks**, turn each chunk into an **embedding** (a list of numbers that represents its meaning), and find the chunks whose embeddings are closest to the question. Chunk size pulls in two directions. LangChain's documentation for its parent-document retriever states both: small pieces let embeddings reflect their meaning accurately (a long text can make the embedding lose meaning), but you also want pieces long enough to retain context.

**Parent-child chunking**, also called *small-to-big* retrieval, separates what you **search** from what you **return**:

- **Child chunks** are small pieces. They are embedded, indexed and matched against the query.
- **Parent chunks** are the larger units the children came from. LangChain notes a parent can be the whole raw document or just a larger chunk.
- Each child stores its **parent id**, the key that points back to its parent.

## Why it matters

With one chunk size you must pick a side. Small chunks match precisely, but the model then reads a sentence stripped of its neighbours: the exception, the definition or the condition that follows may be missing. Large chunks keep that surrounding text, but each embedding blends several topics, so matching gets blurrier. Parent-child chunking gives the search the small chunks and gives the model the big ones.

## When to use it

Use it when:

- answers depend on text around the matching passage (policies with exceptions, specifications, legal clauses, tutorials);
- your documents have natural larger units, such as sections, that make sense to read as a whole;
- small chunks retrieve well but the generated answers are incomplete.

Skip it when chunks are already self-contained, or when every extra token in the prompt is expensive and parents are large. If the problem is that a chunk is ambiguous on its own, such as not naming the product it describes, adding context to the chunk (see Contextual Retrieval) may fit better than returning more text.

## How it works

1. **Split** each document into parents (whole documents, or larger chunks such as sections).
2. **Split** each parent into children, and copy the parent's id into each child's metadata.
3. **Index only the children** in the vector store. Store the parents separately, in a plain key-value store keyed by id.
4. **Search** with the query and take the best-matching children.
5. **Collect the parent ids** of those children, keeping each id once, in the order the children ranked. LangChain's `MultiVectorRetriever`, which its parent-document retriever extends, does exactly this, then fetches those parents from the document store and drops any it cannot find.
6. **Send the parents** to the model as context.

```text
query -> search children -> [c7 (parent B), c2 (parent A), c8 (parent B)]
      -> unique parent ids in order -> [B, A]
      -> fetch parents B, A -> prompt
```

## Types and variants

| Variant | What it does | Trade-off |
|---|---|---|
| Child to document | Children point to the whole original document | Maximum context, but the prompt fills up quickly |
| Child to larger chunk | Children point to a section-sized parent | Usual compromise; parent size needs tuning |
| Several child sizes to one parent | LlamaIndex's guide cuts the same base chunk into children of several sizes (128, 256 and 512 in its example), all pointing to one larger chunk | More index entries, more chances to match |
| Other references | LlamaIndex also shows summaries and generated questions that refer to a bigger chunk | Extra generation work at indexing time |

Where the parents live is a design choice. LangChain's retriever puts only the small chunks in the vector store and keeps parents in a separate document store. LlamaIndex's example adds the original larger chunk to the same index alongside its smaller sub-chunks. Whichever you pick, test it.

## Worked example

A handbook is split into sections (parents). Each section is split into short pieces (children). Three children are indexed:

| Child | Parent | Text |
|---|---|---|
| r-0 | refunds | refunds are issued within 14 days |
| r-1 | refunds | digital items are not refundable |
| s-0 | shipping | standard shipping takes 5 days |

The query `are days` (scored by word overlap, as in the lab) matches all three children: r-0 contains both words, r-1 contains `are`, and s-0 contains `days`. The three hits map to only **two parents**: the whole refunds section once, and the shipping section once. The model therefore sees the sentence about digital items, which the best-matching child did not contain, and context is not wasted on a repeated section.

Note the consequence: asking for `k` children does not give you `k` parents. If you want five distinct parents, search for more children.

## Common mistakes

- **Returning duplicate parents.** Several top children usually share a parent. Deduplicate while keeping rank order.
- **Choosing parent size by habit.** Huge parents burn prompt space and bring distracting text. Parents that are too small remove the benefit. Tune with recall@k and answer quality on your own questions.
- **Losing the link.** If a child's parent id is missing from the parent store, LangChain's retriever silently drops that hit. Monitor for it.
- **Citing the parent when you could cite the child.** Keep the matched child's id and position so a citation can point at the exact passage, while the model reads the full parent.
- **Not deciding what the reranker ranks.** You can rerank children (precise) and then expand, or rerank parents (more context per item). Pick one deliberately.

## Key takeaways

- Search small chunks, return their larger parents: precise matching and enough context.
- Every child carries its parent's id, and parents live in a store looked up by id.
- Return each parent once, in the order of its best-ranked child.
- Parent size is a tunable trade-off; check it with retrieval metrics and answer quality.
