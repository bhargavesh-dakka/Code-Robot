---
id: document-parsing
world: rag
title: Document Parsing
prerequisites: [data-collection-and-ingestion]
difficulty: beginner
lab: null
sources:
  - {title: "Unstructured docs: Partitioning", url: "https://unstructured.readthedocs.io/en/latest/core/partition.html"}
  - {title: "Unstructured docs: Document Elements", url: "https://unstructured.readthedocs.io/en/latest/introduction/overview.html"}
last_verified: 2026-12-25
questions:
  - id: q-document-parsing-1
    type: multiple_choice
    prompt: "A PDF repeats the line 'Confidential - Page 3 of 40' at the bottom of every page. What does a structure-aware parser let you do about it?"
    options:
      - "Nothing; every line must be embedded"
      - "Detect it as a footer element and drop it before chunking"
      - "Merge it into the next heading"
      - "Convert it into a table"
    correct: 1
  - id: q-document-parsing-2
    type: fill_blank
    prompt: "Partitioning a document in a library like Unstructured produces a list of document ___ such as Title, NarrativeText and ListItem."
    accepted: [elements, element]
  - id: q-document-parsing-3
    type: match_pairs
    prompt: "Match each element type to what it represents."
    pairs:
      - ["Title", "A heading"]
      - ["NarrativeText", "Body paragraphs of prose"]
      - ["ListItem", "One bullet or numbered entry"]
      - ["Table", "Content laid out in rows and columns"]
---
**Document parsing** turns a raw file (PDF, Word document, web page, spreadsheet, email) into clean text, ideally with some structure. A file is a container; the model needs the words inside it, in a sensible order.

## Why it matters

Every later stage works on what parsing produced. If a two-column page is read straight across, sentences from different columns get interleaved. If a footer is kept, it is repeated in many chunks and pollutes search. If a table is flattened carelessly, its numbers lose their row and column labels. No chunking or embedding step can reliably repair text that was extracted badly, so this is the cheapest place to protect quality.

## How it works

Different file types need different readers, so a parsing tool first works out the file type. Unstructured, for example, detects it automatically and falls back to the file extension if detection is unavailable, then calls the matching reader.

Rather than one long string, a structure-aware parser returns a list of **elements**, each with a type. Unstructured's types include `Title`, `NarrativeText`, `ListItem`, `Table`, `Header`, `Footer`, `PageBreak`, `Image` and `FigureCaption`. Because each piece is labelled, you can keep what you need and drop the rest. For instance, keep titles and narrative text, discard headers, footers and page breaks.

```python
elements = partition(filename="handbook.pdf")   # list of typed elements
keep = [e for e in elements
        if e.category in ("Title", "NarrativeText", "ListItem", "Table")]
```

Element types also guide the next step. A `Title` is a natural place to start a new chunk, and a `Table` is usually better kept whole than cut mid-row.

## A common mistake

Never looking at the parsed output. Always read a few parsed documents by eye, especially the messy ones such as scans, slide decks and multi-column reports, before building anything on top. Spot-checking takes minutes and finds problems that otherwise show up later as mysterious bad answers.

Also keep the metadata the parser gives you, such as file name and page, so you can cite the source later.
