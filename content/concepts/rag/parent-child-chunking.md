---
id: parent-child-chunking
world: rag
title: Parent-Child Chunking
prerequisites: [chunking-strategies]
difficulty: advanced
lab: null
sources:
  - {title: "LangChain reference: ParentDocumentRetriever", url: "https://reference.langchain.com/python/langchain-classic/retrievers/parent_document_retriever/ParentDocumentRetriever"}
  - {title: "LlamaIndex docs: Recursive Retriever + Node References", url: "https://developers.llamaindex.ai/python/framework/integrations/retrievers/recursive_retriever_nodes/"}
last_verified: 2026-12-25
questions:
  - id: q-parent-child-chunking-1
    type: multiple_choice
    prompt: "In parent-child chunking, which pieces are embedded and searched, and which are sent to the model?"
    options:
      - "Parents are embedded; children are sent to the model"
      - "Both are embedded; only the shortest is sent"
      - "Children are embedded and searched; their larger parents are sent to the model"
      - "Neither is embedded; keyword search finds the parent directly"
    correct: 2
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
      - "Return that parent once, so the context is not wasted on repeats"
      - "Send that parent four times so it counts more"
      - "Drop the parent because duplicates signal an error"
      - "Re-embed the parent and search again"
    correct: 0
---
Chunk size pulls in two directions. **Small chunks** make precise embeddings, because one chunk is about one thing. But a small chunk handed to the model may lack the surrounding explanation it needs. **Large chunks** keep that context, but their embeddings blur several topics together. LangChain's docs for its parent-document retriever describe exactly this conflict: small documents embed most accurately, yet you also want pieces long enough to retain context.

## The idea

**Parent-child chunking** (also called *small-to-big* retrieval) separates what you search from what you return:

- **Child chunks:** small pieces that you embed and index. They are what the query is matched against.
- **Parent chunks:** the larger unit each child came from, stored separately. LangChain notes a "parent" can be the whole original document or just a larger chunk.
- Every child stores its **parent id**.

At query time you search children, then use their parent ids to return the parents. LlamaIndex's recursive-retriever guide shows the same pattern under the name "node references": smaller chunks of different sizes referring to a bigger chunk.

## Example

A policy handbook is split into sections (parents). Each section is split into short paragraphs (children), and only paragraphs are embedded. The question "How long do refunds take?" matches the child paragraph "Refunds are issued within 14 days of approval." The retriever returns its whole **Refunds** section, including the exceptions listed two paragraphs later that the child alone did not contain.

## Details that matter

- **Deduplicate parents.** Several top children often share one parent; return it once and fill the remaining slots with other parents.
- **Choose parent size deliberately.** Huge parents waste context tokens and bring back distracting text. Too small and you lose the benefit. Tune it with recall@k and answer quality on your own questions.
- **Cite precisely.** Keep the matched child's id and span so a citation can point at the exact passage while the model reads the full parent.
- **Mind rerankers.** Decide whether you rerank children (precise, but then expand) or parents (more context per item).

## Common mistake

Indexing parents *and* children together in one search index. Large parents can then compete with their own pieces, and you reintroduce the blurry embeddings you were avoiding. The usual design (in LangChain's retriever the vector store holds only the small chunks) is to index children only and keep parents in a plain store looked up by id.
