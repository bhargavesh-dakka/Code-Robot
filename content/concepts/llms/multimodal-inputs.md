---
id: multimodal-inputs
world: llms
title: Multimodal Inputs
prerequisites: [tokenization, context-windows]
difficulty: intermediate
lab: multimodal-inputs-lab
sources:
  - {title: "Claude docs: Vision", url: "https://platform.claude.com/docs/en/build-with-claude/vision"}
  - {title: "OpenAI: Images and vision", url: "https://developers.openai.com/api/docs/guides/images-vision"}
last_verified: 2026-12-28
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
  - id: q-multimodal-inputs-4
    type: multiple_choice
    prompt: "Anthropic's vision guide gives a tip about ordering the parts of a message when your use case allows it. What is it?"
    options:
      - "Put the image first and the text question after it"
      - "Put the text question first and the image after it"
      - "Mix text and images in random order to avoid bias"
      - "Order does not matter in any case, so never think about it"
    correct: 0
---
## What it is

A **modality** is a kind of data: text, images, audio, documents and so on. A **multimodal** model accepts more than one kind. This lesson covers **multimodal inputs**, meaning what you send *to* the model, mostly **images**. The ability to process image inputs is often called **vision**.

In an API request, the user's message is no longer one string. It becomes a list of **content parts**, where each part has a type (such as text or image) and a source or value. For an image, the source is how you supply it:

- a **URL** pointing to an image hosted online;
- the image itself encoded as **base64** (text that represents the file's bytes) and embedded in the request;
- a **file ID**, after you upload the file once through the provider's Files API and refer to it later.

Both Anthropic and OpenAI document these three options for images (OpenAI describes its base64 form as a data URL).

## Why it matters

Many real inputs are not plain text: screenshots, charts, scanned forms, photos of whiteboards, product pictures. Without vision you would need separate tools to describe them first. With it, one request can combine the picture and your question.

Images also change your budget. Both providers say images are converted into **tokens** and billed as input tokens, and OpenAI adds that image tokens count toward your tokens-per-minute rate limits. A pile of large images can cost far more than the text around them.

## When to use it

Use image inputs to:

- describe a picture, read visible text or answer questions about its content;
- read charts, screenshots and dense documents;
- compare several images in one request (OpenAI documents putting multiple images in the content list).

Avoid relying on them for jobs the documentation lists as weak spots (see limitations below), or where a different tool is more exact, such as reading structured data that you could get directly from the source system.

## How it works

1. **Build the message** as a list of parts: images plus a text instruction.
2. **Send** it; the provider converts each image into tokens the model can read alongside your text.
3. **Receive** text back (for this lesson; some providers can also produce images, which is a different feature).

Practical details from the docs:

- **Order.** Anthropic suggests that, when your use case allows it, you put images before the text. Text before images still works well.
- **Resizing.** Providers may shrink very large images before processing. That caps token cost but can make small text harder to read. Pre-resizing or cropping yourself gives you control.
- **Compression.** Lossy formats such as JPEG can add artifacts that hurt results; heavy compression can make text hard to read.
- **Limits.** Providers set limits on image and request size. Anthropic's page, for example, lists different size limits on different platforms, so check the docs for the one you use.

## Types and variants

| Way to supply an image | Good for | Watch out for |
|---|---|---|
| URL | Images already hosted somewhere the provider can reach | The URL must be reachable; your organisation may restrict URL images |
| Base64 | One-off or private images, and platforms that accept only base64 | Makes the request body larger |
| File ID | The same image reused across requests | Needs an upload step and a stored file |

Field names differ by provider. Anthropic uses `image` parts with a `source` object (type `base64`, `url` or file ID). OpenAI's Responses API uses `input_image` and `input_text` parts. Always follow the docs for the API you call.

## Worked example

Below is a **generic** message structure (not any single vendor's exact format) holding one image and one question. It shows the *idea*: a list of typed parts, image first.

```json
{
  "role": "user",
  "content": [
    { "type": "image", "source": { "kind": "url", "value": "https://example.com/chart.png" } },
    { "type": "text", "text": "What trend does this chart show?" }
  ]
}
```

A program that builds these messages should also **validate** them before sending: the list is not empty, every part has a known type, text parts are not blank, every image has a known source kind, and the number of images stays within your limit. Catching a malformed message locally is cheaper than a failed request. The lab on the right has you build and validate this structure.

Cost intuition: Anthropic's page states that tokens per image depend on its size and that oversized images are downscaled to cap the cost. Because the exact rules and prices change, look them up for your model instead of memorising a number.

## Common mistakes

- **Ignoring image cost.** Images are tokens. Resize or crop to what the task needs.
- **Sending tiny or blurry images.** Anthropic warns of errors with low-quality, rotated or very small images; OpenAI lists small text and rotation as weak spots.
- **Trusting counts and positions blindly.** Both providers say counting objects and precise spatial reasoning can be approximate.
- **Using image answers for high-stakes decisions unchecked.** Both docs say the model is not suited to interpreting specialised medical scans such as CT or MRI, and Anthropic advises human oversight where precision matters.
- **Assuming one API's format works elsewhere.** Part names and fields differ, so read the docs of the provider you call.

## Key takeaways

- Multimodal inputs mean a message made of typed parts, such as text and images.
- An image can be supplied by URL, base64 or an uploaded file ID.
- Images become tokens that are billed and rate-limited like other input, and large ones may be downscaled.
- Image quality, size and ordering affect results; small text suffers most.
- Validate the message structure before sending, and verify the model's answers when accuracy matters.
