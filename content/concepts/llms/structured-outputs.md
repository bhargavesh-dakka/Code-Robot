---
id: structured-outputs
world: llms
title: Structured Outputs
prerequisites: [prompt-engineering]
difficulty: intermediate
lab: structured-outputs-lab
sources:
  - {title: "OpenAI docs: Structured model outputs", url: "https://developers.openai.com/api/docs/guides/structured-outputs"}
  - {title: "Claude docs: Structured outputs", url: "https://platform.claude.com/docs/en/build-with-claude/structured-outputs"}
  - {title: "JSON Schema reference: object", url: "https://json-schema.org/understanding-json-schema/reference/object"}
last_verified: 2026-12-28
questions:
  - id: q-structured-outputs-1
    type: multiple_choice
    prompt: "A model returns JSON that passes your schema check, but the extracted date is wrong. What does this show?"
    options:
      - "The schema was not strict enough, so the API is faulty"
      - "Structured outputs only work for numbers, not dates"
      - "The temperature must have been set to zero"
      - "A schema controls the shape of the output, not whether its content is true"
    correct: 3
  - id: q-structured-outputs-2
    type: fill_blank
    prompt: "To make an API return JSON with specific fields, you describe those fields in a JSON ___ and send it with the request."
    accepted: [schema, "json schema"]
  - id: q-structured-outputs-3
    type: ordering
    prompt: "Order a safe workflow for using structured outputs in an application."
    items:
      - "Define the JSON schema for the data you need"
      - "Send the schema with the request"
      - "Check for a refusal or an incomplete response"
      - "Parse the JSON and validate business rules the schema cannot express"
  - id: q-structured-outputs-4
    type: multiple_choice
    prompt: "Which of these does OpenAI say your application must still handle even when you use Structured Outputs?"
    options:
      - "Converting JSON into plain prose"
      - "Choosing the tokenizer"
      - "Refusals, incomplete responses and API errors"
      - "Adding commas between fields"
    correct: 2
---
## What it is

**Structured outputs** is an API feature that makes a model's answer follow a shape you define, so your code receives data instead of prose. You describe the shape in a **JSON Schema**: a standard, machine-readable description of a JSON document (its fields, their types, which fields are required). **JSON** is the plain-text format for objects (`{"name": "Ada"}`), arrays and simple values that almost every programming language can parse.

Two related terms:

- **JSON mode** guarantees only that the output is valid JSON, not that it has the fields you wanted.
- **Strict tool use** applies the same idea to the arguments a model passes when it calls one of your functions.

## Why it matters

Code that reads a model's answer is brittle. One missing field, a number returned as text, or a friendly sentence around the JSON can crash the next step. Claude's docs list "invalid JSON, missing fields, inconsistent types" as problems that can appear even with careful prompting, and name that as a reason to use the feature. OpenAI describes the benefits as schema adherence, explicit refusals you can detect in code, and simpler prompts that no longer need strongly worded formatting rules.

Without it you write defensive parsing and retry loops for every call. With it you still validate, but failures become rare and well defined.

## When to use it

Reach for structured outputs when a program, not a person, reads the answer:

- extracting fields from text or images (names, dates, amounts);
- sorting content into a fixed set of categories;
- producing a report or an API response in a known format;
- anything where a retry for bad formatting is costly.

You can skip it for free-form chat, drafting or brainstorming, where prose is the goal. OpenAI also separates two uses: use **function calling** when the model should connect to your tools or data, and a structured **response format** when you want the model's reply to the user to have a particular shape.

## How it works

1. **Describe** the structure once, as a raw JSON Schema or as a type in your language (SDKs accept types such as Pydantic models in Python or Zod schemas in TypeScript and convert them).
2. **Send** the schema with the request. Parameter names differ by provider, so check the docs for yours.
3. **Receive** JSON that follows the schema in the response's text.
4. **Parse and validate.** Parse the text into an object, then check what the schema cannot say.

A schema for a sales lead might be:

```json
{
  "type": "object",
  "properties": {
    "name": {"type": "string"},
    "plan_interest": {"type": "string"},
    "demo_requested": {"type": "boolean"}
  },
  "required": ["name", "plan_interest", "demo_requested"],
  "additionalProperties": false
}
```

`required` and `additionalProperties` matter because plain JSON Schema is permissive: by default, leaving a property out is valid and so is adding extra ones. Both OpenAI's and Claude's examples list every field in `required` and set `additionalProperties` to `false`.

## Types and variants

| Approach | What you get | Weak spot |
|---|---|---|
| Ask for JSON in the prompt | Usually JSON | Nothing enforces the format; you parse defensively |
| JSON mode | Valid JSON | Fields and types can still be wrong |
| Schema-constrained output | Output that follows your schema | Only a supported subset of JSON Schema works; the content can still be wrong |
| Strict tool use | Tool names and arguments that match your schema | Applies to calls, not to the final answer |

On Claude, the schema applies to the model's direct output, not to tool results or its thinking, so it can reason freely and still return structured output. Claude also documents that in rare cases a response may not match the schema.

## Worked example

Input text: "Ada Lovelace asked about the Pro plan and wants a demo."

Three possible replies from a model that was only asked for JSON in the prompt (no schema enforcement), checked against the lead schema above:

| Reply | Problem | Result |
|---|---|---|
| `Sure! {"name": "Ada Lovelace", "plan_interest": "Pro", "demo_requested": true}` | Prose around the JSON | Must be extracted before parsing |
| `{"name": "Ada Lovelace", "plan_interest": "Pro"}` | Required `demo_requested` missing | Fails validation |
| `{"name": "Ada Lovelace", "plan_interest": "Pro", "demo_requested": "yes"}` | Wrong type: string, not boolean | Fails validation |

The sandbox lab has you build these two steps: pull the JSON object out of surrounding text, then validate it against a tiny schema.

Now suppose the reply is valid and says `"plan_interest": "Enterprise"`. The schema is satisfied, yet the text said Pro. Only your own checks (or a human) can catch that.

## Common mistakes

- **Treating valid shape as correct content.** A schema constrains structure, not truth. OpenAI says your application still has to validate business rules the schema does not express.
- **Ignoring refusals and truncation.** OpenAI says your application still needs to handle refusals, incomplete responses and API errors. A response cut off by a token limit may be unfinished.
- **Using free-text fields where an enum would do.** An `enum` (a fixed list of allowed values) narrows what the model can say.
- **Assuming every schema feature is supported.** Providers support a subset. Read the current limits.
- **Skipping a fallback path.** Log failures and retry or route to a human.

## Key takeaways

- Structured outputs constrain a model's answer to a JSON Schema so code can parse it.
- Plain JSON Schema is permissive; list fields in `required` and set `additionalProperties` to `false`.
- A valid shape does not prove a true answer. Validate business rules and handle refusals and incomplete responses.
- Use function calling for tools and a structured response format for the reply itself.
