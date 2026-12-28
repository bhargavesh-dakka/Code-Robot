---
id: hallucinations
world: llms
title: Hallucinations
prerequisites: [context-windows]
difficulty: beginner
lab: hallucinations-lab
sources:
  - {title: "Kalai et al.: Why Language Models Hallucinate (arXiv:2509.04664)", url: "https://arxiv.org/abs/2509.04664"}
  - {title: "Claude docs: Reduce hallucinations", url: "https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-hallucinations"}
last_verified: 2026-12-28
questions:
  - id: q-hallucinations-1
    type: multiple_choice
    prompt: "Which best describes a hallucination?"
    options:
      - "The model refuses to answer a question"
      - "The model outputs fluent, plausible text that is false or not supported by the provided context"
      - "The model runs out of room in its context window"
      - "The model repeats the user's question back"
    correct: 1
  - id: q-hallucinations-2
    type: fill_blank
    prompt: "A technique that reduces, but does not eliminate, hallucinations is to give the model explicit permission to say \"I ___ know\" when unsure."
    accepted: [don't, dont, do not, "don’t"]
  - id: q-hallucinations-3
    type: ordering
    prompt: "Order the quote-first workflow for answering from a long document."
    items:
      - "Provide the document in the prompt"
      - "Ask the model to extract word-for-word quotes relevant to the question"
      - "Ask it to answer using only those quotes"
      - "Check each claim against a supporting quote and drop unsupported ones"
  - id: q-hallucinations-4
    type: multiple_choice
    prompt: "A model's answer reads fluently and sounds sure of itself. What does that tell you about whether it is correct?"
    options:
      - "It is probably correct, because the model checked it first"
      - "It is correct whenever the temperature is set to zero"
      - "It is correct as long as the question was short"
      - "Nothing reliable: fluent wording is not evidence of truth"
    correct: 3
---
## What it is

A **hallucination** is model output that sounds confident and fluent but is false, or is not supported by the context you gave the model. Claude's docs describe it as text that is factually incorrect or inconsistent with the given context.

Two situations are worth telling apart:

- **Wrong about the world:** the model states a fact that is simply untrue, such as an invented citation or API name.
- **Unfaithful to the source:** you supplied a document, and the answer says something the document does not say or contradicts it.

The second kind is the one you can check mechanically, because you hold the source.

## Why it matters

A hallucinated number, legal clause, quotation or function name can look exactly like a correct one. If you ship it without checks, users receive wrong answers delivered with confidence, and they cannot tell by reading alone. The cost is highest in high-stakes areas such as medical, legal, financial or security work.

## When to use it

You do not "use" hallucinations; you plan for them. Defences matter most when:

- the answer will drive a decision or be shown to customers;
- the task is factual (extraction, question answering, summaries of documents);
- you can supply the evidence, so the answer can be compared with it.

For creative writing, brainstorming or style work, invented content is often the goal, so the same checks do not apply.

## How it works

Why does it happen? A language model is trained to produce plausible text, not to look facts up. One research paper (Kalai et al., 2025) argues that hallucinations arise like errors in a binary classification task: if true and false statements cannot be told apart, a model that guesses will sometimes say something false. The authors add that training and benchmarks commonly reward guessing over admitting uncertainty, like a student who always writes *something* on an exam, and that hallucinations persist even in state-of-the-art systems. This is one research explanation, not the only one.

So the practical defence is to **constrain the model to evidence and make claims checkable**. Claude's docs list these techniques:

- **Allow "I don't know".** Explicitly permit the model to say it lacks information.
- **Quote first.** For long documents, ask for word-for-word quotes, then answer using only those quotes.
- **Cite and verify.** Ask for a supporting quote for each claim; retract any claim with no quote.
- **Restrict knowledge.** Tell the model to use only the provided documents.
- **Best-of-N.** Run the same prompt several times; inconsistent answers can signal hallucination.
- **Iterative refinement.** Feed the output back and ask the model to verify or expand its statements.

## Types and variants

| Defence | Idea | Cost |
|---|---|---|
| Permission to abstain | Make "not stated" an acceptable answer | Almost free |
| Quote-first | Evidence is extracted before the answer | Extra tokens and a second step |
| Verify with citations | Every claim must point at support | Extra checking code |
| Consistency checks | Compare repeated runs | Several calls per question |
| Programmatic checks | Compare the answer with the source in code | Engineering effort; limited by what code can see |

## Worked example

Source passage: "Refunds take 5 business days after approval. Shipping costs 4 dollars."

Model answer: "Refunds take 50 business days. Premium members get free shipping worldwide."

Read each sentence against the source:

1. "Refunds take 50 business days." Close to the source but the number differs, so it is **unsupported**.
2. "Premium members get free shipping worldwide." The source says nothing about premium members or free shipping, so it is **unsupported**.

A crude automatic check treats a sentence as supported when most of its content words (words that carry meaning, not filler such as "the") appear in the source. Sentence 1 has five content words (`refunds`, `take`, `50`, `business`, `days`) and four of them are in the source, a ratio of 0.8. Sentence 2 has six (`premium`, `members`, `get`, `free`, `shipping`, `worldwide`) and only `shipping` appears, a ratio of about 0.17. With a threshold of 0.9, both are flagged; with 0.8, only sentence 2.

This word-overlap check is a teaching toy. It misses a claim that reverses the source by dropping a small word (the source says refunds are *not* available; the answer says "Refunds are available", and every word still appears in the source), and it wrongly flags a correct paraphrase that uses different words. Real systems use quote matching, citations, or other models. The sandbox lab has you build the toy check and see its limits.

Example prompt line to combine with the techniques above: *"Answer only from the report below. If the report does not say, reply 'Not stated in the report'."*

## Common mistakes

- **Judging an answer by how confident it sounds.** Fluency says nothing about truth.
- **Believing the problem is solved once documents are supplied.** Claude's docs say these techniques significantly reduce hallucinations but do not eliminate them; validate critical outputs.
- **Hiding the evidence.** Showing sources lets users catch errors (see Grounding with IDs).
- **Checking only the surface.** A claim can reuse the source's words and still reverse their meaning.
- **Treating one explanation as settled.** The research on causes is active.

## Key takeaways

- A hallucination is fluent output that is false or unsupported by the supplied context.
- Models guess when uncertain, and training and evaluation often reward guessing, so expect some errors.
- Reduce them by allowing "I don't know", quoting first, requiring support for each claim and restricting the model to your documents.
- No technique removes them completely, so verify anything important.
