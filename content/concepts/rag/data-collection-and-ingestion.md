---
id: data-collection-and-ingestion
world: rag
title: Data Collection and Ingestion
prerequisites: []
difficulty: beginner
lab: data-collection-and-ingestion-lab
sources:
  - {title: "Lewis et al.: Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", url: "https://arxiv.org/abs/2005.11401"}
  - {title: "Unstructured docs: Ingest overview", url: "https://docs.unstructured.io/open-source/ingestion/overview"}
  - {title: "Unstructured docs: Document elements and metadata", url: "https://docs.unstructured.io/open-source/concepts/document-elements"}
  - {title: "Unstructured docs: Cleaning", url: "https://docs.unstructured.io/open-source/core-functionality/cleaning"}
last_verified: 2026-12-28
questions:
  - id: q-data-collection-and-ingestion-1
    type: multiple_choice
    prompt: "Your company's refund policy PDF was just replaced with a new version. In a RAG system, what is the right way to make answers reflect it?"
    options:
      - "Retrain the language model on the new PDF"
      - "Add a sentence to every user question asking the model to guess the change"
      - "Re-ingest the changed file so its old content in the store is replaced"
      - "Wait for the model provider to release a newer model"
    correct: 2
  - id: q-data-collection-and-ingestion-2
    type: ordering
    prompt: "Put the typical ingestion stages in order, from source files to a searchable store."
    items:
      - "Collect the raw files from their sources"
      - "Parse them into clean text"
      - "Split the text into chunks"
      - "Embed the chunks and store them"
  - id: q-data-collection-and-ingestion-3
    type: fill_blank
    prompt: "In RAG, new knowledge is added by updating the external data store, not by changing the model's ___."
    accepted: [weights, weight, parameters, parameter, parametric memory]
  - id: q-data-collection-and-ingestion-4
    type: multiple_choice
    prompt: "A file was deleted from the shared drive, but its chunks are still in your store. What is the most likely consequence?"
    options:
      - "Nothing happens, because deleted files cannot be retrieved"
      - "Outdated text can still be retrieved and quoted"
      - "The embedding model must be retrained from scratch"
      - "All the other files in the store become unreadable"
    correct: 1
---
## What it is

**Retrieval-augmented generation (RAG)** gives a language model information it was not trained on by looking it up at question time. The lookup happens in an external store of your own documents. **Ingestion** is the work of getting those documents into that store in a form that can be searched.

Key terms:

- **Source:** where a document lives, such as a folder, cloud storage, a wiki, a ticket system or a database.
- **Record:** one document or row you collected.
- **Metadata:** facts *about* a record, such as its file name or last-modified date.
- **Provenance:** where a piece of text came from. You keep it in metadata.
- **Store (index):** the searchable collection that the retriever queries.

## Why it matters

The original RAG paper combines two memories. The model's own learned knowledge is its **parametric memory**. The searchable external collection, a dense vector index of Wikipedia in the paper, is its **non-parametric memory**. The authors point out that knowledge in the external memory can be updated at test time. In one experiment they asked the same system about world leaders using an index built from a 2016 Wikipedia dump and one built from a 2018 dump; each index answered correctly for its own year, and the mismatched pairs did poorly, which shows that replacing the index changes what the system knows. A model that keeps everything in its parameters needs further training to change. The paper also lists provenance (being able to say where an answer came from) as something plain language models find hard.

That is the practical appeal of RAG, and it is also the catch: **answers can only be as good and as fresh as what you ingested.** Duplicate, messy or outdated content in the store leads to repeated, noisy or wrong answers.

## When to use it

You do ingestion in every RAG system. How much care it needs depends on the situation:

- **Small and static** (a few short documents that never change): a simple one-time load is enough.
- **Growing or changing** (wikis, policies, tickets): you need a repeatable job with stable ids and a re-sync step.
- **Multiple sources:** you need clean-up, duplicate handling and metadata so you can tell sources apart.

If all your text comfortably fits in a prompt, you may not need retrieval at all, so measure before building a pipeline.

## How it works

Ingestion is a chain of stages, each feeding the next. Unstructured's ingest documentation describes a flow similar to an extract, transform, load (ETL) data pipeline: **index** the sources to find documents, **filter** what you do not want, **download** the content, **partition** (parse) it into structured elements, optionally **chunk** it, optionally **embed** it, then stage and upload it to a destination.

In plain terms:

1. **Collect** files and records from where they live.
2. **Clean and parse** each into clean text (the next lesson covers parsing). Cleaning includes tasks such as removing extra whitespace; Unstructured ships cleaning functions for this.
3. **Deduplicate.** The same text can arrive from several sources. Keep one copy.
4. **Attach metadata**, including where the text came from.
5. **Chunk** the text into pieces of a useful size.
6. **Embed** the chunks as vectors and **store** them with their text and metadata.

**Keep provenance.** Parsing tools track metadata such as `filename`, `file_directory`, `last_modified` and `filetype`, and some also record the page. That lets you filter results, show a source next to an answer, and decide what to refresh. Stable ids help too: Unstructured's default element id is a deterministic hash of the element's text, position, page and file name, so re-running on the same input gives the same id.

## Types and variants

| Style | What it does | Trade-off |
|---|---|---|
| One-time import | Load everything once | Simple, but the store goes stale |
| Scheduled re-sync | Re-scan sources and apply the differences | Needs stable ids and a rule for "changed" |
| Event-driven update | Update when a source reports a change | Fresher, but more moving parts |

For re-sync, a rule for "changed" can be a modified date, a version number or a hash of the content. Pick one and apply it consistently.

## Worked example

A store holds three files. A fresh scan finds three files, but not the same three:

| File | In store (modified) | In scan (modified) | Action |
|---|---|---|---|
| `hr/leave.md` | 2026-01-10 | 2026-03-05 | replace (changed) |
| `it/vpn.md` | 2026-02-01 | 2026-02-01 | keep (unchanged) |
| `hr/travel.md` | 2026-01-10 | not found | remove |
| `faq/refunds.md` | not stored | 2026-03-01 | add |

The plan is therefore: add 1, replace 1, remove 1, keep 1. "Replace" means deleting the old chunks of `hr/leave.md` and adding the new ones, not just appending.

Now cleaning and deduplication. Two records arrive, `faq/refunds.md` with the text `"  Refunds are   issued within\n14 days. "` and a copy `old/refunds-copy.md` with `"refunds are issued within 14 days."`. After collapsing whitespace both become the same text when compared in lowercase, so only the first is kept: `"Refunds are issued within 14 days."`, with metadata `{source: "faq/refunds.md", modified: "2026-03-01"}`. The lab asks you to write exactly these steps.

## Common mistakes

- **Treating ingestion as a one-time import.** Real document sets change. Give each source a stable id, replace the chunks of an updated file, and delete the chunks of removed files. Otherwise the store quietly keeps stale and duplicate content, and the model confidently quotes an outdated policy.
- **Appending instead of replacing.** An edited file then exists twice, in old and new form.
- **Throwing metadata away.** Without a source and a date you cannot cite, filter or refresh.
- **Skipping deduplication.** Repeated text crowds the results with copies of the same passage.
- **Over-trusting a simple duplicate rule.** An exact-match rule misses reworded copies, and aggressive normalising can merge texts that really differ. Check a sample by eye.

## Key takeaways

- RAG updates knowledge by changing the external store, not the model. The store's quality limits the answers' quality.
- Ingestion is a chain: collect, clean and parse, deduplicate, attach metadata, chunk, embed, store.
- Keep provenance for every record: source, page and last-modified date.
- Plan re-ingestion from the start: add new files, replace changed ones, remove deleted ones.
