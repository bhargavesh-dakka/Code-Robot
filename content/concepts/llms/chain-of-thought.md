---
id: chain-of-thought
world: llms
title: Chain of Thought
prerequisites: [prompt-engineering]
difficulty: intermediate
lab: chain-of-thought-lab
sources:
  - {title: "Wei et al.: Chain-of-Thought Prompting Elicits Reasoning in Large Language Models (arXiv:2201.11903)", url: "https://arxiv.org/abs/2201.11903"}
  - {title: "Kojima et al.: Large Language Models are Zero-Shot Reasoners (arXiv:2205.11916)", url: "https://arxiv.org/abs/2205.11916"}
  - {title: "Claude docs: Thinking", url: "https://platform.claude.com/docs/en/build-with-claude/thinking"}
  - {title: "Claude docs: Thinking pricing", url: "https://platform.claude.com/docs/en/build-with-claude/thinking/pricing"}
last_verified: 2026-12-28
questions:
  - id: q-chain-of-thought-1
    type: fill_blank
    prompt: "In chain-of-thought prompting, the model writes out ___ reasoning steps before giving its final answer."
    accepted: [intermediate, step-by-step, step by step, multiple, several]
  - id: q-chain-of-thought-2
    type: match_pairs
    prompt: "Match each technique to how it elicits reasoning."
    pairs:
      - ["Few-shot chain of thought", "Provide worked examples that include their reasoning steps"]
      - ["Zero-shot chain of thought", "Add an instruction such as \"Let's think step by step\" with no examples"]
      - ["Reasoning models", "Generate internal reasoning on their own before answering"]
  - id: q-chain-of-thought-3
    type: multiple_choice
    prompt: "What is the main cost of asking a model to reason step by step?"
    options:
      - "It always lowers accuracy"
      - "It makes the context window smaller"
      - "It generates extra tokens, which adds cost and latency"
      - "It prevents the model from using examples"
    correct: 2
  - id: q-chain-of-thought-4
    type: multiple_choice
    prompt: "A model's written reasoning ends with a confident final answer. What is the sound way to treat it?"
    options:
      - "Trust it, because showing steps guarantees correct reasoning"
      - "Check the steps and the answer where you can, because nothing guarantees the reasoning path is correct"
      - "Ignore the steps and ask again until two answers match"
      - "Assume the answer is wrong, because long outputs are unreliable"
    correct: 1
---
## What it is

**Chain-of-thought (CoT) prompting** means getting a language model to write out **intermediate reasoning steps** before it states its final answer. A *prompt* is the text you send to the model. A *chain of thought*, in the words of the original research paper, is a series of intermediate natural-language reasoning steps that lead to the final output.

Instead of jumping straight to "8", the model first writes something like "4 muffins cost 4 x 3 = 12, and 20 - 12 = 8", and then answers.

## Why it matters

A model produces text one token at a time. If the very first tokens it writes are the answer, it has no room to work anything out. Anthropic's thinking guide puts it this way: without thinking, the first words are already the answer, with no chance to test an idea or catch a mistake first.

Writing the steps gives the model that room. The 2022 paper by Wei and colleagues reported that chain-of-thought prompting improved results on arithmetic, commonsense and symbolic reasoning tasks, and that these gains appeared in sufficiently large models. The authors also stress a limit: there is no guarantee that a reasoning path is correct, so a chain can still end in a wrong answer.

## When to use it

Reach for it when the task needs **several steps**, for example:

- arithmetic and word problems;
- logic puzzles and planning;
- multi-step data extraction where one result feeds the next.

Skip it for simple lookups, short rewrites, classification with an obvious answer or anywhere latency and cost matter more than the last bit of accuracy. The extra reasoning text is real output you pay for and wait for. Also check whether your model already reasons on its own (see the Reasoning Models lesson), because then you often do not need to ask.

## How it works

You change the **prompt** so that the model's reply contains steps. There are two classic ways.

**Few-shot CoT.** You give the model a few worked examples (*exemplars*), each containing a question, the reasoning steps and the answer. The model imitates that pattern on a new question. Wei et al. built prompts from such triples of input, chain of thought and output.

**Zero-shot CoT.** You give no examples, only a trigger sentence. Kojima et al. showed that adding "Let's think step by step" is enough to make large models produce reasoning. Their method has two stages: first generate the reasoning, then run a second prompt that ends with an **answer trigger** such as "Therefore, the answer is" to pull out the final answer in a predictable place.

That second idea matters in code: if the reasoning and the answer are mixed together, your program must **extract** the answer reliably. Giving the model a fixed marker (such as "The answer is ...") makes parsing simple, and you can then check the arithmetic steps separately.

## Types and variants

| Variant | What you provide | Trade-off |
|---|---|---|
| Few-shot CoT | Worked examples with reasoning | Strong, but you must write good examples and they use up context |
| Zero-shot CoT | One trigger sentence | Cheap to set up; works across many task types |
| Reasoning models | Nothing special; the model thinks before answering | Built-in, but billed and limited as output tokens (see next lesson) |
| Structured steps | A requested format, such as numbered steps and a final line | Easier to parse and verify |

Providers with built-in thinking keep that reasoning separate from the answer. In Anthropic's API, for instance, thinking tokens are billed as output tokens whether or not the text is shown. Details differ by provider, so read the current docs for yours.

## Worked example

Question: *A café sells muffins at $3 each. Sam buys 4 muffins and pays with a $20 note. How much change does Sam get?*

Without CoT, a model might simply answer a number. With a zero-shot CoT prompt:

```text
Q: A café sells muffins at $3 each. Sam buys 4 muffins and pays
   with a $20 note. How much change does Sam get?
A: Let's think step by step.
```

A good reply:

```text
4 * 3 = 12
20 - 12 = 8
The answer is 8
```

Your code can now do two cheap checks: take the text after the last "The answer is" (here `8`), and verify each line of the form `a op b = c`. If a step said `4 * 3 = 13`, the check would flag line 1 even if the final answer looked plausible. The lab on the right builds exactly these two helpers.

For scale, Kojima et al. reported that on the MultiArith benchmark, adding the trigger sentence raised the accuracy of a large model from 17.7% to 78.7%. That is one paper's result for one model, not a promise for yours; always measure on your own task.

## Common mistakes

- **Treating the reasoning as proof.** A fluent chain can still contain a wrong step. Verify what you can, and do not display the chain as guaranteed fact.
- **Using it everywhere.** It adds tokens, cost and delay. Use it where the task needs steps.
- **Mixing reasoning and answer with no marker.** If your parser guesses where the answer is, it will sometimes guess wrong.
- **Using the first match instead of the last.** Reasoning text can mention intermediate results that look like answers; the final stated answer is the one that counts.
- **Piling it on top of a reasoning model without testing.** Some models already reason internally; measure whether the extra prompt helps.

## Key takeaways

- Chain of thought means producing intermediate reasoning steps before the final answer.
- Few-shot CoT uses worked examples; zero-shot CoT uses a trigger such as "Let's think step by step".
- Steps cost extra tokens and time, so use them for multi-step problems.
- A fixed answer marker makes the final answer easy to extract and the steps easy to check.
- Written reasoning does not guarantee correctness; verify.
