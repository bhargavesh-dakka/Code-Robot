# Curriculum map: LLMs and RAG worlds

Authored prerequisite graph and difficulty tiers (a design decision; the source PDF is only an unordered list).
Placement completes every concept in a passed tier, so tiers are meaningful: *beginner* = no prior AI knowledge needed,
*intermediate* = needs the basics, *advanced* = needs the intermediate material.
The RAG world is deliberately standalone (no cross-world prerequisites) so learners can enter it directly.

## LLMs (26)

| # | id | title | tier | prerequisites |
|---|---|---|---|---|
| 1 | tokenization | Tokenization | beginner | - |
| 2 | transformer-architecture | Transformer Architecture | intermediate | tokenization |
| 3 | self-attention | Self-Attention | intermediate | transformer-architecture |
| 4 | context-windows | Context Windows | beginner | tokenization |
| 5 | temperature-and-top-p | Temperature and Top-p | intermediate | tokenization, context-windows |
| 6 | prompt-engineering | Prompt Engineering | beginner | context-windows |
| 7 | system-prompts | System Prompts | beginner | prompt-engineering |
| 8 | few-shot-prompting | Few-shot Prompting | beginner | prompt-engineering |
| 9 | structured-outputs | Structured Outputs | intermediate | prompt-engineering |
| 10 | prompt-caching | Prompt Caching | intermediate | context-windows |
| 11 | cache-friendly-prompt-order | Cache-friendly Prompt Order | intermediate | prompt-caching, system-prompts |
| 12 | token-pricing | Token Pricing | beginner | tokenization |
| 13 | token-estimation | Token Estimation | intermediate | token-pricing |
| 14 | hallucinations | Hallucinations | beginner | context-windows |
| 15 | grounding-with-ids | Grounding with IDs | intermediate | hallucinations, structured-outputs |
| 16 | model-selection | Model Selection | intermediate | token-pricing, context-windows |
| 17 | kv-cache | KV Cache | advanced | self-attention, context-windows |
| 18 | chain-of-thought | Chain of Thought | intermediate | prompt-engineering |
| 19 | reasoning-models | Reasoning Models | intermediate | chain-of-thought |
| 20 | multimodal-inputs | Multimodal Inputs | intermediate | tokenization, context-windows |
| 21 | open-vs-closed-models | Open vs Closed Models | beginner | tokenization |
| 22 | free-llm-apis | Free LLM APIs | intermediate | model-selection |
| 23 | fine-tuning-with-lora | Fine-tuning with LoRA | advanced | transformer-architecture |
| 24 | qlora | QLoRA | advanced | fine-tuning-with-lora, quantization |
| 25 | quantization | Quantization | advanced | transformer-architecture |
| 26 | distillation | Distillation | advanced | transformer-architecture |

Labs (2): `tokenizer-pipeline-lab` on tokenization; `prompt-assembly-lab` on cache-friendly-prompt-order.

## RAG (21)

| # | id | title | tier | prerequisites |
|---|---|---|---|---|
| 1 | data-collection-and-ingestion | Data Collection and Ingestion | beginner | - |
| 2 | document-parsing | Document Parsing | beginner | data-collection-and-ingestion |
| 3 | chunking-strategies | Chunking Strategies | beginner | document-parsing |
| 4 | embeddings | Embeddings | beginner | - |
| 5 | cosine-similarity | Cosine Similarity | beginner | embeddings |
| 6 | vector-databases | Vector Databases | intermediate | embeddings, cosine-similarity |
| 7 | pgvector | pgvector | intermediate | vector-databases |
| 8 | metadata-filtering | Metadata Filtering | intermediate | vector-databases, chunking-strategies |
| 9 | bm25-keyword-search | BM25 Keyword Search | intermediate | chunking-strategies |
| 10 | hybrid-search | Hybrid Search | intermediate | bm25-keyword-search, vector-databases |
| 11 | reranking | Reranking | intermediate | hybrid-search |
| 12 | agentic-rag | Agentic RAG | advanced | reranking, query-rewriting |
| 13 | citations | Citations | intermediate | metadata-filtering |
| 14 | recall-at-k | Recall@k | intermediate | vector-databases |
| 15 | hnsw-indexes | HNSW Indexes | advanced | vector-databases |
| 16 | query-rewriting | Query Rewriting | intermediate | vector-databases |
| 17 | hyde | HyDE | advanced | query-rewriting |
| 18 | contextual-retrieval | Contextual Retrieval | advanced | chunking-strategies, hybrid-search |
| 19 | parent-child-chunking | Parent-Child Chunking | advanced | chunking-strategies |
| 20 | graphrag | GraphRAG | advanced | hybrid-search |
| 21 | mrr-and-ndcg | MRR and nDCG | advanced | recall-at-k |

Labs (2): `chunking-pipeline-lab` on chunking-strategies; `hybrid-retrieval-lab` on hybrid-search.
