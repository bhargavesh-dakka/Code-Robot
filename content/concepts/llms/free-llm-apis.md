---
id: free-llm-apis
world: llms
title: Free LLM APIs
prerequisites: [model-selection]
difficulty: intermediate
lab: null
sources:
  - {title: "Gemini API: Rate limits (one provider's example)", url: "https://ai.google.dev/gemini-api/docs/rate-limits"}
  - {title: "Gemini API Additional Terms of Service (one provider's example)", url: "https://ai.google.dev/gemini-api/terms"}
  - {title: "OpenAI Help: Best practices for API key safety", url: "https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety"}
last_verified: 2026-12-25
questions:
  - id: q-free-llm-apis-1
    type: multiple_choice
    prompt: "Which is a realistic trade-off to check before sending real user data to a provider's free tier?"
    options:
      - "Free tiers always have the same terms as paid tiers"
      - "Free-tier prompts may be used to improve the provider's products, unlike some paid terms"
      - "Free tiers guarantee the same capacity as paid tiers"
      - "Free tiers are exempt from rate limits"
    correct: 1
  - id: q-free-llm-apis-2
    type: fill_blank
    prompt: "Keep API keys out of browser code and out of your ___, loading them from environment variables or a secrets manager on a server."
    accepted: ["git repository", "repository", "repo", "git", "source code", "source control", "version control", "git repo", "code repository"]
  - id: q-free-llm-apis-3
    type: multiple_choice
    prompt: "Your app gets a 429 rate-limit error from a free tier. What is the sound response?"
    options:
      - "Retry instantly in a tight loop until it works"
      - "Wait and retry after a short delay, slow your request rate, and design for the limit"
      - "Treat it as a bug in your prompt and rewrite the prompt"
      - "Embed several free keys in the front end and rotate them"
    correct: 1
  - id: q-free-llm-apis-4
    type: multiple_choice
    prompt: "Which use of a free tier is most appropriate?"
    options:
      - "Prototyping and learning with non-sensitive sample data"
      - "Processing customers' confidential documents"
      - "Running the production backend with no fallback"
      - "Hardcoding the key in a mobile app so users can call it directly"
    correct: 0
---
A **free LLM API** lets you call a hosted model without paying, usually through a provider's free tier. They are great for learning and prototypes, but "free" always comes with trade-offs that you should read, not assume.

## What free tiers typically trade off

- **Rate limits.** Providers cap usage, for example by requests per minute, tokens per minute and requests per day. Exceeding any one limit returns an error (often HTTP 429). Limits can differ by model, and one provider's docs say they are tighter for experimental and preview models.
- **Capacity is not promised.** The same page says its stated limits are not guaranteed and actual capacity may vary. Expect interruptions and plan for them.
- **Data-use terms.** Free access may be paid for with your data. As an example, one provider's terms say that content sent through its unpaid quota can be used to improve its products and may be read by human reviewers, and they warn against submitting sensitive, confidential or personal information. Their paid terms differ. Terms are provider-specific, so read yours.
- **Availability.** Which models and regions are included can change, and terms may restrict where free access may be used; the same provider requires paid services when serving users in certain regions.

## How to check current terms

Do not rely on a blog post or a table from last month. Open the provider's own **rate-limit/quota page**, **pricing page** and **terms or data-use page**, and look at the dashboard for the limits that apply to your account. Note the date you checked, and expect it to change.

## Build so you can switch

Free tiers shift, so keep the model name, base URL and key in configuration, not scattered through code. This ties back to model selection: choose the model by task fit, and treat "free" as one input, not the goal.

```text
on 429:  wait, retry with a growing delay, slow your request rate, then fall back or fail gracefully
```

## Keys and production

- Never put a key in browser or mobile code, or commit it to git. Use environment variables or a secrets manager, and call the provider from your own server. OpenAI's key-safety guide gives these same rules.
- If a key leaks, rotate it immediately.
- Do not build production on a free tier. With limits and capacity not guaranteed, outages and throttling become your users' problem.

## Common mistake

Pasting real customer data into a free tier because the demo worked. Use fake or public sample data until you have read the data-use terms and moved to terms that fit your needs.
