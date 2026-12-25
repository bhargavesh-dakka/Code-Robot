---
id: bm25-keyword-search
world: rag
title: BM25 Keyword Search
prerequisites: [chunking-strategies]
difficulty: intermediate
lab: null
sources:
  - {title: "Apache Lucene: BM25Similarity (API docs)", url: "https://lucene.apache.org/core/10_0_0/core/org/apache/lucene/search/similarities/BM25Similarity.html"}
  - {title: "Sentence Transformers docs: Retrieve & Re-Rank", url: "https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html"}
  - {title: "Qdrant docs: Overview (lexical search)", url: "https://qdrant.tech/documentation/overview/"}
last_verified: 2026-12-25
questions:
  - id: q-bm25-keyword-search-1
    type: multiple_choice
    prompt: "A user searches for the exact error code 'E-4012'. Which retrieval method is naturally strong here, and why?"
    options:
      - "Embedding search, because it ignores exact characters"
      - "Neither; error codes cannot be searched"
      - "A reranker alone, because it needs no candidates"
      - "BM25, because it matches the literal term"
    correct: 3
  - id: q-bm25-keyword-search-2
    type: fill_blank
    prompt: "BM25 matches literal words, so it does not recognise ___: different words with the same meaning."
    accepted: [synonyms, synonym]
  - id: q-bm25-keyword-search-3
    type: match_pairs
    prompt: "Match each BM25 ingredient to its job."
    pairs:
      - ["k1", "Limits how much repeated occurrences of a term keep adding to the score"]
      - ["b", "Controls how strongly document length is normalised"]
      - ["idf", "Gives rarer terms more weight than common ones"]
  - id: q-bm25-keyword-search-4
    type: multiple_choice
    prompt: "In a 1,000-chunk index, the word 'the' appears in nearly every chunk and 'E-4012' appears in 3. Which term contributes more to a BM25 score when matched?"
    options:
      - "'the', because it appears most often"
      - "'E-4012', because rarer terms get a higher idf weight"
      - "Both equally"
      - "Neither; BM25 ignores individual words"
    correct: 1
---
**BM25** is a classic keyword ranking formula. Given a query's words, it scores each document (in RAG, each chunk) by how well those exact words match, and returns the best-scoring ones. It is the ranking function behind search in Lucene-based engines such as Elasticsearch, and is also offered by some vector databases.

## Why it matters

Embedding search can miss exact technical terms and unique identifiers, such as an error code, a function name or a part number. Keyword search finds literal matches reliably, though it cannot connect synonyms, acronyms or spelling variants. The two methods fail differently, which is why they are paired in hybrid search.

## How it works

BM25 combines three ideas. Lucene's documentation describes them as parameters or components:

1. **Term frequency with saturation (`k1`):** a chunk that mentions a query word more often scores higher, but with diminishing returns, so repeating a word 50 times does not beat repeating it 5 times by much.
2. **Length normalisation (`b`):** a match in a short chunk counts for more than the same match in a very long one. `b` sets how strongly length is corrected.
3. **Inverse document frequency (idf):** rare words are more informative than common ones. Lucene computes idf as `log(1 + (N - n + 0.5) / (n + 0.5))`, where N is the number of documents and n is how many contain the term.

A worked idf example with N = 1,000 (natural log):

| Term appears in | idf |
|---|---|
| 10 chunks | about 4.56 |
| 500 chunks | about 0.69 |

Lucene's defaults are `k1 = 1.2` and `b = 0.75`; other systems may differ, so check yours. Text is also split into terms before matching, and the way a system does that (for example its handling of case) changes what counts as a match.

## Chunking matters here too

BM25 scores whatever unit you index. Very large chunks dilute rare terms and get length-penalised; very small ones may lack the context words from the query. Use the same chunks you embed, so keyword and vector results can be compared and merged.

## A common mistake

Expecting BM25 to understand intent. A search for "car" will not match a chunk that only says "automobile". Use it for what it is good at, exact and rare terms, and combine it with semantic search for the rest.
