---
id: structured-outputs
world: llms
title: Structured Outputs
prerequisites: [prompt-engineering]
difficulty: intermediate
lab: null
sources:
  - {title: "OpenAI docs: Structured model outputs", url: "https://developers.openai.com/api/docs/guides/structured-outputs"}
  - {title: "Claude docs: Structured outputs", url: "https://platform.claude.com/docs/en/build-with-claude/structured-outputs"}
  - {title: "Gemini API docs: Prompt design strategies", url: "https://ai.google.dev/gemini-api/docs/prompting-strategies"}
last_verified: 2026-12-25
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
**Structured outputs** is a feature where you give the API a **JSON Schema**, a formal description of the fields and types you expect, and the model's answer is constrained to follow it. The result is data your code can parse, not prose you must interpret.

## Why it matters

When code reads a model's answer, one missing field or stray sentence can break the next step. Asking for JSON in the prompt helps, but Claude's docs list "invalid JSON, missing fields, inconsistent types" as problems that can occur even with careful prompting, which is when to use the feature. Google's Gemini docs likewise suggest using the structured output feature for a more complex JSON Schema, not prompt wording alone. Typical uses: extracting data from text, sorting content into categories, and producing reports a program will consume.

## How it works

You describe the structure once, as a schema or a type in your language (for example a Pydantic model in Python), and send it with the request. The provider returns JSON that follows it. Both OpenAI and Claude document a `required` list and `additionalProperties: false` in their examples. Parameter names differ by provider, and only some schema features are supported, so check the docs for your model.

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

Input: "John Smith is interested in the Enterprise plan and wants a demo."  
Output: `{"name": "John Smith", "plan_interest": "Enterprise", "demo_requested": true}`

## A common mistake

Equating *valid shape* with *correct content*. OpenAI is explicit that your application still has to handle refusals, incomplete responses and API errors, and validate business rules the schema does not express. A well-formed answer can still hold a wrong date or an invented value. Claude's docs add that in rare cases a response may not match the schema, so keep a fallback path. Treat the output as untrusted input: validate it, log failures, and use fields such as enums to narrow what the model can say.
