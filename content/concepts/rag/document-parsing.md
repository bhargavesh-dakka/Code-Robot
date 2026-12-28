---
id: document-parsing
world: rag
title: Document Parsing
prerequisites: [data-collection-and-ingestion]
difficulty: beginner
lab: document-parsing-lab
sources:
  - {title: "Unstructured docs: Partitioning", url: "https://docs.unstructured.io/open-source/core-functionality/partitioning"}
  - {title: "Unstructured docs: Document elements and metadata", url: "https://docs.unstructured.io/open-source/concepts/document-elements"}
  - {title: "Unstructured docs: Cleaning", url: "https://docs.unstructured.io/open-source/core-functionality/cleaning"}
last_verified: 2026-12-28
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
  - id: q-document-parsing-4
    type: multiple_choice
    prompt: "Why is it worth reading some parsed output by eye before building chunking and search on top of it?"
    options:
      - "Parsing never fails, so checking is only a formality for new teams"
      - "Bad extraction is hard to repair later but cheap to catch early"
      - "Chunking tools refuse to run on text that nobody has read first"
      - "Reading parsed output lets you skip the embedding step entirely"
    correct: 1
---
## What it is

**Document parsing** turns a raw file (PDF, Word document, web page, spreadsheet, email) into clean text, ideally with some structure. A file is a container; the model needs the words inside it, in a sensible order.

Key terms:

- **Parser** (or **partitioner**): the code that reads a file and extracts its content.
- **Element:** one labelled piece of a document, such as a title, a paragraph, a list item or a table.
- **Element type:** the label. Unstructured, a widely used open-source library, includes types such as `Title`, `NarrativeText`, `ListItem`, `Table`, `Header`, `Footer`, `PageBreak`, `Image` and `FigureCaption`.
- **OCR** (optical character recognition): software that reads text out of an image, needed for scanned pages.
- **Metadata:** facts attached to an element, such as file name, page number or the heading it belongs under.

## Why it matters

Every later stage works on what parsing produced. A wrongly read page cannot be fixed by smarter chunking or a better embedding model:

- If a footer is kept, it repeats in many chunks and clutters search.
- If a table is flattened carelessly, its numbers lose their row and column labels.
- If a multi-column page is read in the wrong order, sentences are mixed together. Unstructured's own documentation notes that its layout-based strategy has difficulty ordering elements for multi-column documents.
- If a scan is not run through OCR, there is no text to extract at all.

Parsing is the cheapest place to protect quality in a RAG pipeline.

## When to use it

You parse whenever your sources are not already clean text. Plain text and simple Markdown need little; PDFs, slide decks, scans and web pages need real care.

You can keep parsing light when the files are uniform, well-formed and text-based, such as exported Markdown notes. Invest more when documents are messy, mixed, scanned or full of tables, because quality problems there spread to everything downstream.

## How it works

1. **Detect the file type.** Different formats need different readers. Unstructured's `partition` function uses `libmagic` to detect the type automatically and falls back to the file extension when that is unavailable. If you already know the type, you can call the format-specific function directly.
2. **Extract content.** The reader pulls out text, and for some formats also layout (where things sit on a page), tables and images.
3. **Label the pieces.** The output is not one long string but a list of elements in reading order. A `ListItem` is a narrative element that belongs to a list. `NarrativeText` is made of well-formed sentences and excludes titles, headers, footers and captions.
4. **Attach metadata.** Elements carry fields such as `filename`, `last_modified`, `page_number`, and hierarchy hints like `parent_id`, which can tell you which `Title` an element sits under. Table elements can carry an HTML version of the table.
5. **Clean and filter.** Because each piece is labelled, you can keep what you need and drop the rest, for example keeping titles and narrative text and discarding headers, footers and page breaks. Cleaning helpers also exist for specific problems, such as regrouping paragraphs that were broken into short lines for visual reasons.

```python
elements = partition(filename="handbook.pdf")   # list of typed elements
keep = [e for e in elements
        if e.category in ("Title", "NarrativeText", "ListItem", "Table")]
```

Element types guide the next step. A `Title` is a natural place to start a new chunk, and a `Table` is usually better kept whole than cut mid-row.

## Types and variants

Which approach is used depends on the file.

| Source | Typical approach | Watch out for |
|---|---|---|
| Plain text, Markdown | Read directly, split by simple rules | Hand-wrapped lines that split sentences |
| Word, HTML, slides | Read the file's own structure (headings, lists) | Decorative content, repeated headers |
| PDF with a text layer | Extract text, optionally with layout analysis | Reading order, columns, tables |
| Scan or image | OCR, optionally with layout analysis | Recognition errors, lost structure |
| Spreadsheet, CSV | Treat as a table | Losing column headers (Unstructured returns a CSV as a single `Table` element) |

For PDFs and images, Unstructured offers different **strategies**. For example `hi_res` uses a layout-detection model to classify elements more accurately, while `ocr_only` runs OCR and then treats the result as raw text. Names and defaults change between versions, so read the current documentation.

## Worked example

The lab's toy parser reads a tiny markup. Given this input:

```text
# Leave policy
Employees get annual leave.
Requests go to your manager.

## Steps
1. Open the portal
2. Submit the form
```

it returns five elements, in order:

```text
Title          "Leave policy"
NarrativeText  "Employees get annual leave. Requests go to your manager."
Title          "Steps"
ListItem       "Open the portal"
ListItem       "Submit the form"
```

Two things happened. The two consecutive text lines were **joined into one paragraph**, repairing hand-wrapped lines. And the list became two separate items, not a paragraph that starts with "1.".

Attaching a `section` to each element gives `Leave policy`, `Leave policy`, `Steps`, `Steps`, `Steps` (a title's own section is itself). Now a chunker can keep a paragraph with its heading, and a search result can say which part of the document it came from. Filtering to titles and narrative text would drop the two list items, which shows why you should decide deliberately what to keep.

Real documents are messier than this. This toy handles clean text only and does no layout analysis or OCR.

## Common mistakes

- **Never looking at the parsed output.** Read a few parsed documents by eye, especially the messy ones such as scans, slide decks and multi-column reports. Spot-checking takes minutes and finds problems that otherwise appear later as mysterious bad answers.
- **One parser for everything.** A tool that works for Markdown can fail on scanned PDFs.
- **Flattening tables.** Keep tables as tables, or at least keep their headers with the numbers.
- **Keeping repeated headers and footers.** They add noise to every chunk.
- **Dropping metadata.** Keep the file name, page and heading so you can cite the source later.
- **Treating the layout of the page as the meaning.** Line breaks in a file are often visual, not sentence boundaries.

## Key takeaways

- A parser turns files into text, ideally as typed elements (title, narrative text, list item, table) in reading order.
- Typed elements let you filter noise and give chunking natural boundaries.
- Different formats need different readers, and scans need OCR. Messy layouts cause the most damage.
- Keep metadata such as file name, page and section, and always inspect real parsed output.
