---
id: model-selection
world: llms
title: Model Selection
prerequisites: [token-pricing, context-windows]
difficulty: intermediate
lab: model-selection-lab
sources:
  - {title: "Claude docs: Choosing the right model", url: "https://platform.claude.com/docs/en/about-claude/models/choosing-a-model"}
  - {title: "OpenAI docs: Model selection", url: "https://developers.openai.com/api/docs/guides/model-selection"}
last_verified: 2026-12-28
questions:
  - id: q-model-selection-1
    type: multiple_choice
    prompt: "A team ships the model that tops a public leaderboard without testing it on their own task. What is the main gap in their process?"
    options:
      - "They should have picked the cheapest model instead"
      - "They should have waited for a larger context window"
      - "They never measured the model on their own prompts and data"
      - "Leaderboards are always wrong"
    correct: 2
  - id: q-model-selection-2
    type: ordering
    prompt: "Order the 'efficiency-first' approach to choosing a model."
    items:
      - "Start building with a smaller, cheaper, faster model"
      - "Test your use case thoroughly"
      - "Evaluate whether results meet your requirements"
      - "Move to a more capable model only if there is a specific capability gap"
  - id: q-model-selection-3
    type: fill_blank
    prompt: "Anthropic's guide says the most important step in deciding whether to switch models is a good ___ set built for your own use case."
    accepted: [evaluation, eval, evals, benchmark, test, evaluations]
  - id: q-model-selection-4
    type: multiple_choice
    prompt: "In a weighted scoring table, a model has the highest total score but its context window is smaller than your longest prompt. What should you do?"
    options:
      - "Pick it anyway, because the total score decides"
      - "Exclude it, because a requirement it cannot meet outranks any score"
      - "Lower the weight on context window until it wins"
      - "Average its score with the runner-up"
    correct: 1
---
## What it is

**Model selection** is the process of choosing which language model (and which settings) to use for a given job. A *model* here means a specific hosted or downloadable LLM. A *setting* is something you tune on that model, such as how much it is allowed to "think" (often called reasoning *effort*).

The choice is a balance of three things that both Anthropic's and OpenAI's guides name in some form:

- **Capability:** can the model do the task well, and does it support the features you need?
- **Speed:** how quickly must a response arrive?
- **Cost:** what can you spend while building and when running at scale?

There is rarely a single "best" model. There is a best fit for one task, one quality bar and one budget.

## Why it matters

Model choice changes quality, latency and your bill at the same time. Pick a model that is too weak and users see wrong answers. Pick one that is too strong for a simple job and you pay for capability you never use, and users wait longer.

Choices also age. Providers keep releasing new models, so a decision made once and never revisited slowly drifts away from the best option. OpenAI's guide says to revisit earlier settings whenever a new model comes out.

## When to use it

Do this work whenever you start a feature, and again when one of these changes:

- the **volume** of requests goes up (cost grows with frequency);
- a **requirement** changes, such as a stricter latency target or a new input type like images;
- a **new model** is released;
- quality complaints or the bill tell you the current choice no longer fits.

For a one-off script you run twice, do not over-engineer it. Pick a reasonable model and move on.

## How it works

A sound process has five steps:

1. **Write requirements.** Split them into *hard requirements* (must have, such as "accepts images" or "fits our longest prompt in its context window") and *preferences* (nice to have, such as speed and price).
2. **Filter.** Remove every model that fails a hard requirement. A model that cannot read your input is out, whatever its score elsewhere.
3. **Shortlist and build an eval.** An **eval** (evaluation set) is a collection of realistic inputs with a way to judge the outputs. Anthropic calls a good eval the most important step in deciding whether to switch models.
4. **Measure.** Run the same inputs through each shortlisted model and compare accuracy, response quality and edge-case handling, then weigh that against cost and speed. OpenAI's advice is to keep the *lightest* setting that meets your quality bar.
5. **Decide and monitor.** Ship, watch real usage, and repeat the comparison when something changes.

## Types and variants

Two starting strategies appear in Anthropic's guide:

| Strategy | Start with | Move when | Good for |
|---|---|---|---|
| Efficiency-first | a smaller, faster, cheaper model | tests show a specific capability gap, then step up | prototypes, tight latency, high volume, straightforward tasks |
| Capability-first | a highly capable model | prompts are tuned, then try a lower effort level or a cheaper model | complex reasoning, nuanced understanding, accuracy over cost |

Two more variants are worth knowing:

- **Tune settings before switching models.** Some providers expose an effort setting that trades intelligence for speed and cost. Anthropic notes that tuning effort often works better than switching models.
- **Combine models.** Use a cheaper model for most of the work and a stronger one for hard decisions, so most tokens are billed at the lower rate.

Public benchmarks and provider "recommended for" tables are useful starting points. OpenAI's own page calls its guidance a starting point and tells you to experiment.

## Worked example

Suppose you need a support-ticket summariser. Your longest ticket thread is about 100,000 tokens. The three candidates below are **made-up toy models**, scored 0-10 (higher is better; for cost, higher means cheaper). Your weights are quality 5, speed 3, cost 2.

| Model | Context window | Quality | Speed | Cost | Weighted score |
|---|---|---|---|---|---|
| Alpha | 200,000 | 9 | 4 | 3 | 9×5 + 4×3 + 3×2 = 63 |
| Beta | 200,000 | 7 | 7 | 6 | 7×5 + 7×3 + 6×2 = 68 |
| Gamma | 32,000 | 5 | 9 | 9 | 5×5 + 9×3 + 9×2 = 70 |

Gamma has the highest score, but its 32,000-token window cannot hold your longest thread. That is a **hard requirement**, so Gamma is excluded before scoring matters. Of the rest, Beta (68) beats Alpha (63).

The score only produces a shortlist. You would now run your own eval on Beta, and perhaps Alpha, before deciding. The lab on the right lets you build this filter-then-score-then-rank logic yourself.

## Common mistakes

- **Trusting a leaderboard instead of your own data.** Public results measure someone else's tasks.
- **Starting with the biggest model "to be safe", then never testing a smaller one.** You may be overpaying for years.
- **Scoring before filtering.** A high total can hide a missing must-have feature.
- **Comparing models on a handful of hand-picked prompts.** Include messy inputs and edge cases.
- **Forgetting the setting.** The same model at a different effort or reasoning level can differ in cost, latency and quality, so compare settings too.
- **Treating the choice as permanent.** Revisit it when models, prices or your requirements change, and look up current specs and prices on the provider's page rather than trusting memory.

## Key takeaways

- Choose by balancing capability, speed and cost for your own task, not by reputation.
- Filter out models that fail hard requirements first; only then compare scores.
- A good eval built from your own prompts and data is the most important tool.
- Try tuning settings, a cheaper model, or a model mix before defaulting to the biggest model.
- Re-run the comparison when models or requirements change.
