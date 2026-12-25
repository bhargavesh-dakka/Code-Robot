---
id: multimodal-inputs
world: llms
title: Multimodal Inputs
prerequisites: [tokenization, context-windows]
difficulty: intermediate
lab: null
sources:
  - {title: "Claude docs: Vision", url: "https://platform.claude.com/docs/en/build-with-claude/vision"}
  - {title: "OpenAI: Images and vision", url: "https://developers.openai.com/api/docs/guides/images-vision"}
last_verified: 2026-12-25
questions:
  - id: q-multimodal-inputs-1
    type: multiple_choice
    prompt: "Why should you care about image size when sending pictures to a vision-capable model?"
    options:
      - "Images are free, so size only affects upload time"
      - "The model reads raw pixels directly, so resolution has no effect on cost"
      - "Images are converted into tokens that are billed like other input, and very large images may be downscaled"
      - "Images are always converted to text by a separate OCR step before the model sees them"
    correct: 2
  - id: q-multimodal-inputs-2
    type: match_pairs
    prompt: "Match each way of supplying an image to its description."
    pairs:
      - ["Base64", "Image bytes embedded in the request body"]
      - ["URL", "A link to an image hosted online"]
      - ["File ID", "Upload once, then reference it in later requests"]
  - id: q-multimodal-inputs-3
    type: fill_blank
    prompt: "Providers may shrink very large images before processing, which can make small ___ in the picture harder to read."
    accepted: ["text", "writing", "lettering", "print", "detail", "details"]
---
A **multimodal** model accepts more than one kind of input, or **modality**. The common case today is *image in, text out*: you send a photo, screenshot, chart or scanned page together with a question, and the model replies in text. Providers call this **vision**. Models differ in which modalities they accept, so check the provider's model page.

## Why it matters

Many real documents are visual: invoices, slides, dashboards, UI screenshots. Sending the image can be simpler than extracting text first, and the model can use what it sees of the layout.

## How it works

Images are turned into **tokens** like text, so the lessons on tokenization and context still apply. Claude's docs describe cutting an image into 28x28-pixel patches, each counting as one visual token, and estimating cost by multiplying the token count by the model's input price. The exact patch size, limits and prices belong to each provider and change, so read the current docs.

In an API request, an image is one part of a user message, next to text parts. Typical ways to supply it:

```text
user message:
  - image part  (base64 data | URL | uploaded file ID)
  - text part   "What is the total on this invoice?"
```

Practical points from the provider docs:

- **Order and labels.** Claude's docs suggest putting images before the text question, and labelling each image ("Image 1:", "Image 2:") when you send several.
- **Resizing.** Oversized images are downscaled, which can make small text hard to read. Pre-resize or crop so the important part stays legible.
- **Repeated payload.** Base64 data is resent with the conversation history on every turn. Uploading once and referencing a file ID keeps requests small.
- **Input is not output.** Analysing images and *generating* them are separate capabilities; OpenAI, for example, documents them as different endpoints or tools.

## Common mistake

Assuming the model "sees" an image perfectly. Blurry, tiny or cropped content degrades results, and the image still costs tokens even if the answer is poor. Send the smallest image that keeps the needed detail, and test with your real inputs.
