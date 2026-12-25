---
id: open-vs-closed-models
world: llms
title: Open vs Closed Models
prerequisites: [tokenization]
difficulty: beginner
lab: null
sources:
  - {title: "Open Source Initiative: The Open Source AI Definition 1.0", url: "https://opensource.org/ai/open-source-ai-definition"}
  - {title: "Hugging Face Hub: Licenses", url: "https://huggingface.co/docs/hub/repositories-licenses"}
last_verified: 2026-12-25
questions:
  - id: q-open-vs-closed-models-1
    type: multiple_choice
    prompt: "A model's weights are free to download. Which conclusion is justified?"
    options:
      - "It is open source under the Open Source Initiative's definition"
      - "You can use it for any purpose, including commercially, with no conditions"
      - "You can run it yourself, but you still need to read its licence to know what you may do"
      - "Its training data and training code must also be public"
    correct: 2
  - id: q-open-vs-closed-models-2
    type: match_pairs
    prompt: "Match each term to the best description."
    pairs:
      - ["Open weights (informal)", "The trained parameters can be downloaded; other parts may stay private"]
      - ["Open Source AI (OSI definition)", "Freedoms to use, study, modify and share, with data information, code and parameters available"]
      - ["Hosted closed model", "Reached through the provider's service under its terms"]
      - ["Licence", "The document that sets what you may do with a model"]
  - id: q-open-vs-closed-models-3
    type: fill_blank
    prompt: "Before using a downloaded model in a product, check the model's ___ to see whether commercial use is allowed."
    accepted: ["licence", "license", "licences", "licenses"]
---
Models are often sorted into **open** and **closed**. The words sound simple, but they hide several different questions.

## Three things people mean

- **Closed (hosted).** You use the model through the provider's service, typically an API. You do not receive the weights, and the provider's terms govern use and data handling.
- **Open weights.** The model's **weights** (its learned parameters) can be downloaded, so you can run it on your own machine or servers. "Open weights" is an informal label, not a standard; it says nothing about the training data, the training code, or what you are allowed to do.
- **Open source AI.** The Open Source Initiative (OSI) defines this more strictly. The system must grant freedoms to use, study, modify and share it. Because the preferred form for making modifications includes more than weights, it requires sufficiently detailed **data information**, the **code** used to train and run it, and the **parameters**, under OSI-approved terms. Downloadable weights alone do not meet that bar.

## Licences vary

Each downloadable model comes with a **licence**, and they differ a lot. The Hugging Face Hub, for example, lists many families: permissive ones such as Apache 2.0 and MIT, the OpenRAIL family, research-focused licences, and Creative Commons variants including non-commercial ones. A model can be easy to download and still restrict how you use it. Read the licence on the model's page, and re-read it when you upgrade versions.

## Trade-offs, neutrally

| | Hosted (closed) | Self-run (open weights) |
|---|---|---|
| Setup | Send requests to an API | You provide hardware, serving and updates |
| Data path | Prompts go to the provider, under its terms | Prompts can stay on infrastructure you control |
| Customising | Limited to what the provider offers | You can fine-tune or quantize, if the licence allows |

Neither side is automatically cheaper, better or safer; it depends on your workload, skills and legal needs.

## Common mistake

Saying "open source" when you mean "I can download it". Be precise: say *open weights* for downloadable parameters, and check the licence before building on it.
