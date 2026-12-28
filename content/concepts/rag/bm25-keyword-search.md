---
id: bm25-keyword-search
world: rag
title: BM25 Keyword Search
prerequisites: [chunking-strategies]
difficulty: intermediate
lab: bm25-keyword-search-lab
sources:
  - {title: "Apache Lucene: BM25Similarity (API docs)", url: "https://lucene.apache.org/core/10_0_0/core/org/apache/lucene/search/similarities/BM25Similarity.html"}
  - {title: "Apache Lucene: BM25Similarity.java (source)", url: "https://raw.githubusercontent.com/apache/lucene/main/lucene/core/src/java/org/apache/lucene/search/similarities/BM25Similarity.java"}
  - {title: "Elasticsearch docs: similarity", url: "https://www.elastic.co/docs/reference/elasticsearch/mapping-reference/similarity"}
  - {title: "Elasticsearch docs: Standard analyzer", url: "https://www.elastic.co/docs/reference/text-analysis/analysis-standard-analyzer"}
  - {title: "Sentence Transformers docs: Retrieve & Re-Rank", url: "https://sbert.net/examples/sentence_transformer/applications/retrieve_rerank/README.html"}
last_verified: 2026-12-28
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
## What it is

**BM25** is a classic formula for **keyword search**: given the words in a query, it gives each document a relevance score based on how well those exact words match, and returns the highest-scoring documents. In RAG a "document" is usually a chunk. Lucene credits its introduction to the Okapi system at the TREC-3 evaluation (1994), and Elasticsearch's docs call it the default algorithm in both Elasticsearch and Lucene.

Terms used below:

- **Term**: one word (or other unit) produced by splitting text.
- **Term frequency (tf)**: how many times a term occurs in one document.
- **Document frequency (n)**: how many documents contain the term at least once. **N** is the total number of documents.
- **Document length (dl)** and **average length (avgdl)**: the number of terms in a document, and the average across the collection.

## Why it matters

Embedding search finds text with a similar meaning, but dense vectors can miss specific technical terms or unique identifiers, as Qdrant's documentation puts it. Keyword search finds literal matches reliably: an error code, a function name, a part number. The Sentence Transformers docs note the other side: lexical search looks for literal matches, and will not recognise synonyms, acronyms or spelling variations.

Because the two methods fail on different queries, production RAG systems often use both (the hybrid search lesson).

## When to use it

- Queries contain exact or rare terms: IDs, names, codes, jargon.
- You need an explainable ranking: every score can be traced to matched terms.
- You want a strong, cheap baseline that needs no model and no GPU to index.

Do not rely on it alone when users describe things in their own words ("car" versus "automobile"), or when you search across languages.

## How it works

BM25 scores a document as the sum, over each query term, of the term's **idf** multiplied by a **tf part**. Lucene's source documents both formulas:

```text
idf      = ln(1 + (N - n + 0.5) / (n + 0.5))
tf part  = tf / (tf + k1 * (1 - b + b * dl / avgdl))
score(document) = sum over query terms of  idf * tf part
```

1. **Rarity (idf).** A term found in few documents is informative, so it gets a large weight; a term in almost every document gets a weight near zero. The `1 +` inside the logarithm keeps the value from going negative.
2. **Term frequency with saturation (`k1`).** More occurrences raise the score, but with diminishing returns. The tf part can never exceed 1, no matter how often a term repeats.
3. **Length normalisation (`b`).** `b` runs from 0 to 1 and sets how much document length matters. With `b = 0` length is ignored; with `b = 1` the term frequency is fully scaled by length relative to the average. A match in a short document counts for more than the same match in a very long one.

Lucene's defaults are `k1 = 1.2` and `b = 0.75`. Other systems can differ, so check yours.

Before scoring, text is split into terms by an **analyzer**, and this decides what counts as a match. Elasticsearch's standard analyzer lowercases text and splits on word boundaries; its docs show `Brown-Foxes` becoming the two terms `brown` and `foxes`, so an identifier such as `E-4012` can be split too unless you configure otherwise. Stop-word removal is off by default.

## Types and variants

| Approach | What it matches | Trade-off |
|---|---|---|
| BM25 | Exact terms, weighted by rarity, repetition and length | Fast and explainable; blind to meaning |
| Boolean match | Whether the terms are present at all (Elasticsearch offers this as a similarity) | No ranking by relevance |
| Learned sparse vectors | Terms with weights produced by a model (Qdrant mentions SPLADE++ and miniCOIL) | Can add weight to related terms; needs a model |
| Dense embeddings | Meaning, via vector similarity | Handles synonyms; can miss exact identifiers |

BM25 is also configurable. Lucene exposes `k1` and `b`, and Elasticsearch lets you tune a field's similarity. Treat the defaults as a starting point and change them only if a fixed set of test queries improves.

## Worked example

**Rarity.** In a collection of N = 1,000 chunks (natural logarithm):

| Term appears in | idf |
|---|---|
| 3 chunks | 5.656 |
| 10 chunks | 4.557 |
| 500 chunks | 0.693 |
| 990 chunks | 0.011 |

A term found in 3 chunks is worth about eight times a term found in 500.

**Saturation.** With `idf = 1`, `k1 = 1.2`, `b = 0.75` and a document of average length, the term score for tf = 1, 2, 5, 10 and 50 is 0.455, 0.625, 0.806, 0.893 and 0.977. Ten times as many occurrences (1 to 10) does not even double the score, and it can never pass 1.

**Length.** For tf = 2 and idf = 1: a document half the average length scores 0.727, an average one 0.625 and one twice the average 0.488.

**A tiny corpus.** Four one-sentence chunks: a ("Reset your password from the settings page", 7 words), b ("The password policy requires a long password and a unique password", 11 words), c ("Payment error E4012 means the gateway timed out", 8 words) and d ("The settings page lists every payment method", 7 words). The query `password` matches a and b; with the defaults, a scores 0.336 and b 0.462. Chunk b mentions the word three times but is the longest, and saturation and length normalisation keep it from winning by a large factor. The query `payment gateway` gives c = 0.873 and d = 0.336, because "gateway" appears in one chunk only and so carries the larger idf.

## Common mistakes

- **Expecting BM25 to understand intent.** A search for "car" will not match a chunk that only says "automobile". Combine it with semantic search.
- **Ignoring how text is split.** If an identifier is split into pieces, a query for the whole code may not behave as you expect. Test your hardest identifiers.
- **Treating the score as a probability or comparing it across queries.** It depends on the collection statistics and the query's terms. It is a ranking signal.
- **Tuning `k1` and `b` blindly.** Change them one at a time and compare results on a fixed set of test queries.
- **Mismatched chunking.** BM25 scores whatever unit you index. Use the same chunks you embed, so that keyword and vector results can be merged.

## Key takeaways

- BM25 ranks documents by exact term matches, weighted by rarity (idf), saturating term frequency (`k1`) and length normalisation (`b`).
- It is strong on rare words and identifiers, and blind to synonyms and paraphrases.
- Lucene's formulas are `idf = ln(1 + (N - n + 0.5)/(n + 0.5))` and `tf / (tf + k1 * (1 - b + b * dl / avgdl))`, with defaults 1.2 and 0.75.
- The analyzer that splits text into terms decides what counts as a match.
- Pair it with vector search when you need both exact terms and meaning.
