---
id: embeddings
world: rag
title: Embeddings
prerequisites: []
difficulty: beginner
lab: embeddings-lab
sources:
  - {title: "OpenAI docs: Vector embeddings", url: "https://developers.openai.com/api/docs/guides/embeddings"}
  - {title: "Sentence Transformers docs: Semantic Search", url: "https://sbert.net/examples/sentence_transformer/applications/semantic-search/README.html"}
  - {title: "Qdrant docs: Overview", url: "https://qdrant.tech/documentation/overview/"}
  - {title: "Qdrant: What Is a Vector Database?", url: "https://qdrant.tech/articles/what-is-a-vector-database/"}
last_verified: 2026-12-28
questions:
  - id: q-embeddings-1
    type: multiple_choice
    prompt: "You embedded your documents with model A. At query time you embed the question with model B and compare. What is the problem?"
    options:
      - "None; all embedding models share the same space"
      - "The vectors live in different spaces, so the distances are not meaningful"
      - "The query will be rejected for being too short"
      - "The documents will be deleted from the index"
    correct: 1
  - id: q-embeddings-2
    type: fill_blank
    prompt: "An embedding is a list of floating-point numbers, also called a ___."
    accepted: [vector, vectors]
  - id: q-embeddings-3
    type: multiple_choice
    prompt: "Why can a vector search for 'climate change' return a passage about 'global warming' even though they share no words?"
    options:
      - "It secretly runs a thesaurus lookup first"
      - "It matches exact characters but ignores spelling"
      - "The embeddings of the two texts are close because they have similar meaning"
      - "It only returns the longest passage"
    correct: 2
  - id: q-embeddings-4
    type: ordering
    prompt: "Arrange the steps of embedding-based retrieval in the order they happen."
    items:
      - "Embed every chunk and store its vector"
      - "Embed the user's question with the same model"
      - "Find the stored vectors nearest to the question vector"
      - "Pass the text of the nearest chunks to the language model"
---
## What it is

An **embedding** is a list of numbers that represents a piece of data, most often a sentence, a paragraph or a chunk of a document. A list of numbers like this is called a **vector**, and the number of entries is its **dimension**. A program called an **embedding model** produces the vector.

The model is trained so that texts with similar meaning get vectors that lie close together, and unrelated texts get vectors that lie far apart. OpenAI's embeddings guide puts it simply: the distance between two vectors measures how related the texts are, with small distances suggesting high relatedness.

Embeddings are not limited to text. Qdrant's overview describes embedding models that turn text, images and audio into **dense vectors**: fixed-length lists of numbers.

## Why it matters

Keyword search only finds literal matches. If a user asks about "climate change" and your document says "global warming", the two share no words and a keyword search misses it. Embeddings let you search by **meaning**. The Sentence Transformers documentation says semantic search copes better with synonyms, abbreviations and misspellings than a keyword engine that can only match words.

Without embeddings, a retrieval system for a language model depends on users guessing the same words your documents use.

## When to use it

Reach for embeddings when you need to:

- find passages that answer a question phrased differently from the text (retrieval for RAG, short for retrieval-augmented generation);
- find similar items, cluster texts, recommend related content, or flag outliers. OpenAI lists search, clustering, recommendations, anomaly detection and classification as typical uses;
- handle messy wording, synonyms and abbreviations.

You can skip them when exact matching is enough, such as looking up an order number in a table. Dense vectors can also miss specific technical terms and unique identifiers, which is why Qdrant adds keyword search next to them.

## How it works

Embedding-based retrieval has an ingestion phase and a query phase, and both use the **same** model:

1. **Ingestion.** Embed every chunk and store its vector (usually in a vector database).
2. **Query.** Embed the user's question into the same vector space.
3. **Compare.** Find the stored vectors nearest to the query vector, using a similarity or distance function (the next lesson covers cosine similarity).
4. **Return.** Hand the text behind the nearest vectors to the language model.

Sentence Transformers describes the same idea: embed all entries into a vector space, embed the query into that space, and find the closest entries.

The result of step 3 is only a ranking. OpenAI points out that neither a similarity nor a distance score is the probability that a result is relevant, and recommends choosing a cutoff from labeled queries, including queries that have no relevant answer.

## Types and variants

| Variant | What differs | Trade-off |
|---|---|---|
| Dense text embeddings | Every dimension holds a number. | Capture meaning; may blur exact terms. |
| Sparse or learned-term vectors | Mostly zeros, with weights on particular terms (Qdrant mentions SPLADE++ and miniCOIL). | Better at precise terms; plain keyword-style weights may match synonyms less well. |
| Symmetric vs asymmetric models | Symmetric: query and document are alike in length and content. Asymmetric: a short query against a longer passage. | Sentence Transformers says it is critical to choose the model that fits your task. |
| Other media | Image or audio embeddings. | The same search idea, but a model trained for that data. |

Some providers also let you request a shorter vector. Check your model's documentation for the dimension it produces and for any input limit.

## Worked example

Here are four **made-up** chunks with three-number vectors. The dimensions mean (money, travel, animals). A real model has hundreds or thousands of dimensions that no human labels.

| Chunk | Vector | Cosine with the query |
|---|---|---|
| "How do I get my money back?" | [0.9, 0.1, 0.0] | 0.9980 |
| "Refund policy for returned items" | [0.8, 0.2, 0.0] | 0.9975 |
| "Booking a flight to Paris" | [0.1, 0.9, 0.0] | 0.2815 |
| "Adopting a rescue dog" | [0.0, 0.1, 0.9] | 0.0192 |

The query "refund" gets the vector [0.85, 0.15, 0.0]. The two money-related chunks score close to 1 even though the first chunk never uses the word "refund", while the unrelated chunks score near 0. Cosine similarity compares directions, so length does not matter.

Unit-length vectors also connect two measures. For [0.6, 0.8, 0] and [0.8, 0.6, 0], the cosine is 0.96 and the squared Euclidean distance is 0.08, which is 2 - 2 x 0.96. OpenAI states that its embeddings have unit length and that cosine similarity and Euclidean distance give the same ranking.

## Common mistakes

- **Mixing models.** Vectors from different models live in different spaces. If you embed documents with one model and queries with another, the distances mean nothing. If you switch models, re-embed everything.
- **Treating "similar" as "answers the question".** A passage on the same topic can sit near the question without containing the answer.
- **Reading scores as probabilities.** A score of 0.8 is not "80% relevant". Choose cutoffs by testing on your own data.
- **Using a model that does not fit the task.** A model built for short queries against long passages behaves differently from one built for comparing similar sentences.
- **Expecting exact identifiers to match.** Error codes and product SKUs are often better served by keyword search, covered in later lessons.

## Key takeaways

- An embedding is a vector produced by a model so that similar meanings land close together.
- Use the same model for documents and queries, and re-embed when you change it.
- Search returns a ranking by closeness, not a probability of relevance.
- Dense embeddings find meaning; pair them with keyword search for exact terms.
