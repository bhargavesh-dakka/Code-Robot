---
id: model-selection
world: llms
title: Model Selection
prerequisites: [token-pricing, context-windows]
difficulty: intermediate
lab: null
sources:
  - {title: "Claude docs: Choosing the right model", url: "https://platform.claude.com/docs/en/about-claude/models/choosing-a-model"}
  - {title: "OpenAI docs: Prompt engineering (choosing a model)", url: "https://developers.openai.com/api/docs/guides/prompt-engineering"}
last_verified: 2026-12-25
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
---
**Model selection** is choosing which model to call for a task. There is rarely one best model; you are balancing what the task needs against speed and cost.

## The main criteria

Claude's guide lists three questions: which **capabilities** does the application need, how fast must it respond (**speed**), and what is the **cost** budget in development and production? Add a practical fourth from earlier lessons: will your prompt plus the output **fit in the context window**, and can you afford the tokens (see Token Estimation and Token Pricing)?

OpenAI's docs describe typical trade-offs:

- Larger models are more effective at understanding prompts and solving problems across domains; smaller ones are generally faster and cheaper.
- Reasoning models, which generate internal reasoning before answering, suit complex, multi-step tasks but are generally slower and more expensive than non-reasoning models.

## Two ways to start

- **Efficiency-first:** begin with a faster, cheaper model, test, and upgrade only for specific gaps. Good for prototypes, tight latency and high-volume simple work.
- **Capability-first:** begin with a highly capable model for hard reasoning or high-stakes work, then try to lower cost by optimizing prompts, trying a lower effort setting, or a more efficient model.

Some providers expose an effort or reasoning-level setting. Claude's guide says tuning effort often works better than switching models, so treat it as a dial to try before changing models.

## Decide with evidence

Build tests specific to your task, run your real prompts and data through each candidate, and compare accuracy, response quality and edge-case handling, then weigh that against cost. Both vendors' docs push this: Claude's guide calls a good evaluation set the most important step, and OpenAI recommends evaluation suites and pinning production apps to specific model snapshots so behaviour does not shift under you.

You can also **combine models**: route easy, high-volume work to a cheaper model and escalate hard cases to a stronger one.

## Common mistakes

- Choosing by name, hype or a public leaderboard instead of your own evals.
- Using the strongest model for everything, then being surprised by the bill.
- Never re-evaluating. Models are updated and replaced, so your choice needs rechecking against current model lists and prices, which are not repeated here because they change.
