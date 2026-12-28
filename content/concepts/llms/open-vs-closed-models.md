---
id: open-vs-closed-models
world: llms
title: Open vs Closed Models
prerequisites: [tokenization]
difficulty: beginner
lab: open-vs-closed-models-lab
sources:
  - {title: "Open Source Initiative: The Open Source AI Definition 1.0", url: "https://opensource.org/ai/open-source-ai-definition"}
  - {title: "Hugging Face Hub: Licenses", url: "https://huggingface.co/docs/hub/repositories-licenses"}
last_verified: 2026-12-28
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
  - id: q-open-vs-closed-models-4
    type: multiple_choice
    prompt: "A model page on a hub is tagged with the licence name 'other'. What is the right next step?"
    options:
      - "Read the licence text before building on it"
      - "Assume it is the most permissive kind of licence"
      - "Assume it is the same as the licence of the previous model version"
      - "Ignore it; the licence tag only matters for datasets"
    correct: 0
---
## What it is

Models are often sorted into **open** and **closed**. The words sound simple, but they hide three different questions.

- **Closed (hosted).** You use the model through the provider's service, typically an **API** (a way for your program to send requests over the internet). You do not receive the **weights**, the learned numbers that make up the trained model. The provider's terms govern what you may do and how your data is handled.
- **Open weights.** The weights can be downloaded, so you can run the model on your own machine or servers. This is an informal label, not a standard. It says nothing about the training data, the training code, or what you are allowed to do with the model.
- **Open Source AI.** The Open Source Initiative (OSI) gives this phrase a strict meaning. The system must grant the freedoms to **use**, **study**, **modify** and **share** it. Because the "preferred form" for making modifications covers more than weights, the definition asks for three things: sufficiently detailed **data information**, the **code** used to train and run the system, and the **parameters**, with the pieces made available under OSI-approved terms.

A **licence** is the legal document that says what you may do with a model. It is separate from the question of whether you can download it.

## Why it matters

Mixing these ideas up causes real trouble:

- A team downloads a model because it is "open", then discovers its licence does not allow the commercial product they are building.
- A company assumes that "open" means its data never leaves its servers, but actually sends prompts to a hosted service.
- Someone calls a model "open source" in a document, and a reader then expects they can reproduce its training.

Choosing between hosted and self-run also shapes your privacy posture, your costs, and how much of the system you must operate yourself.

## When to use it

Think about this choice at the start of a project, and again whenever you change models.

- **Hosted is a natural start** when you want to build quickly, have no spare hardware, and your data can be sent to the provider under its terms.
- **Self-running open weights is worth considering** when prompts must stay on infrastructure you control, when you need to customise the model itself (for example fine-tuning or quantization, which you will meet in later lessons), or when you want to avoid depending on one provider.
- You can skip deep analysis for a quick experiment with sample data. Once real users, real data or money are involved, do the checklist below.

## How it works

Work through the questions in order. The lab turns them into a small function.

1. **Can you download the weights?** If not, the model is hosted-only (closed).
2. **If you can, what do you actually receive?** Weights alone make it *open weights*. Open Source AI would also need data information, code and parameters under OSI-approved terms.
3. **What does the licence say?** Find it on the model's page. Check commercial use, any use restrictions, attribution duties and conditions on derived models.
4. **Do your requirements force a side?** Private data and a need to modify the weights push towards self-running. Having no hardware or operations skills pushes towards hosted.
5. **Write down the reasons.** A recommendation you cannot explain is hard to review.

On the Hugging Face Hub the licence is part of the model card's metadata. The Hub lists many licence families: permissive ones such as Apache 2.0 and MIT, the OpenRAIL family, Creative Commons variants (some non-commercial), and vendor-specific "community" or "terms of use" licences. When a repository is tagged `other` or `unknown`, there is no standard name to rely on, and the licence text itself must be read.

## Types and variants

| | Hosted (closed) | Self-run (open weights) |
|---|---|---|
| Setup | Send requests to an API | You provide hardware, serving and updates |
| Data path | Prompts go to the provider, under its terms | Prompts can stay on infrastructure you control |
| Customising | Limited to what the provider offers | You can fine-tune or quantize, if the licence allows |
| What you get | A service | Files you can store, version and inspect |
| Main risk | Terms, availability and pricing can change | Licence limits, plus the operating burden |

Neither column is automatically cheaper, better or safer. It depends on your workload, your skills and your legal needs.

## Worked example

A small team builds an assistant over **confidential support tickets**. They plan to sell it, they have no GPU servers yet, and they do not need to modify the weights. In the lab's toy rules this is:

```text
needsPrivateData: true   needsWeights: false   hasOps: false   commercial: true
```

Three licence situations lead to three different answers:

| What they found in the licence | Toy result | Reasons fired |
|---|---|---|
| Commercial use allowed | `self-run` | private data; must build serving first |
| Terms unclear or not yet read | `read-the-licence` | private data; must build serving first; licence not confirmed |
| Non-commercial only | `none` | private data; must build serving first; licence forbids commercial use |

Notice what the toy refuses to do: it never answers "fine" when the licence is unread. Notice also that "self-run" still lists the operating cost as a reason to plan, not a reason to stop. If the team could instead send tickets to a hosted service under suitable terms, the same toy would answer `hosted` with no extra work.

The toy is a teaching device, not legal advice. Real licences contain conditions that no true/false field can capture.

## Common mistakes

- **Saying "open source" when you mean "I can download it".** Be precise: say *open weights* for downloadable parameters.
- **Assuming a download means permission.** A model can be easy to fetch and still forbid commercial use or certain uses.
- **Trusting a short label.** A tag such as `other` means the licence has its own text. Read it.
- **Reading the licence once.** A new version of a model can come with different terms. Re-read when you upgrade.
- **Equating self-run with free.** You pay in hardware, engineering time and maintenance instead of per-request fees.

## Key takeaways

- *Closed*, *open weights* and *Open Source AI* are three different things. The OSI definition asks for data information, code and parameters under open terms, not just downloadable weights.
- A model's licence decides what you may do. Always read the actual licence on the model's page, and again after upgrades.
- Hosted and self-run trade setup effort, data path and customisability. Neither is always better.
- Write down the reasons behind your choice so others can check it.
