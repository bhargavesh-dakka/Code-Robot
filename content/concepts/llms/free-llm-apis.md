---
id: free-llm-apis
world: llms
title: Free LLM APIs
prerequisites: [model-selection]
difficulty: intermediate
lab: free-llm-apis-lab
sources:
  - {title: "Gemini API: Rate limits (one provider's example)", url: "https://ai.google.dev/gemini-api/docs/rate-limits"}
  - {title: "Gemini API Additional Terms of Service (one provider's example)", url: "https://ai.google.dev/gemini-api/terms"}
  - {title: "OpenAI API docs: Rate limits", url: "https://developers.openai.com/api/docs/guides/rate-limits"}
  - {title: "OpenAI Help: Best practices for API key safety", url: "https://help.openai.com/en/articles/5112595-best-practices-for-api-key-safety"}
  - {title: "Amazon Builders' Library: Timeouts, retries, and backoff with jitter", url: "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/"}
last_verified: 2026-12-28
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
## What it is

A **free LLM API** lets you call a hosted language model without paying, usually through a provider's **free tier**. An **API** is the interface your program uses to send a prompt over the internet and receive the model's answer. Free tiers are meant for learning and prototyping.

"Free" always comes with conditions. They fall into three groups, and you should read all three instead of assuming:

- **Limits** on how much you may use.
- **Terms** about your data and where the service may be used.
- **No promises** about capacity, models offered, or how long the offer stays the same.

## Why it matters

A prototype that works on your laptop can fail in front of real users for reasons that have nothing to do with your code. You may exceed a limit and start getting errors. The provider may handle your prompts under terms you never read. A key you pasted into a public file may be abused. Each of these is cheap to prevent early and expensive to discover late.

## When to use it

- **Good fit:** learning, tutorials, hackathons, prototypes, and trying a model before you commit to it, using fake or public sample data.
- **Poor fit:** customers' confidential data, or the production backend of a product people depend on. Without guaranteed capacity, outages and throttling become your users' problem.
- **In between:** a side project can start on a free tier, as long as it has a plan to move to terms that fit once real users arrive.

Treat "free" as one input to model selection, not the goal. Choose by task fit first.

## How it works

**Rate limits.** Providers cap usage along several dimensions at once, commonly **requests per minute (RPM)**, **tokens per minute (TPM)** and **requests per day (RPD)**. A request must fit under every one of them: one provider's documentation says that exceeding any limit triggers an error, and gives the example that with a limit of 20 requests per minute, a 21st request inside that minute fails even if the token limits are fine. The same page says limits can differ by model, can be tighter for experimental and preview models, apply per project rather than per key, and are not guaranteed. The usual error is HTTP status **429**.

**What a good client does.**

1. **Slow down before you hit the limit.** Keep a record of recent requests and wait when you are at the limit (a *client-side rate limiter*).
2. **Retry with backoff.** After a failure, wait, and wait longer after each further failure. This is **exponential backoff**. Cap the wait and limit the number of retries. Amazon's engineering write-up explains why: retries are "selfish", since they spend the server's capacity to improve your odds, and when a service is overloaded, aggressive retries can make things worse.
3. **Add jitter.** A small random extra delay stops many clients from retrying at exactly the same moment. OpenAI's docs also advise adding a small random delay when no retry delay is given.
4. **Obey the server.** Providers may send headers such as `Retry-After` (how long to wait) or `x-should-retry`. OpenAI documents both: follow the delay, and stop if told not to retry.
5. **Retry only what can succeed.** A 429 or a server error may work later. A request rejected for being malformed will fail the same way every time. Even a 429 is not always temporary: OpenAI says to check the error code, because some 429s are billing or quota errors that waiting will not fix.

**Data terms.** As one example, a provider's terms say that content sent through its unpaid quota can be used to improve its products and may be read by human reviewers, and they tell you not to submit sensitive, confidential or personal information. Its paid terms say prompts are not used to improve products. Which rules apply can even depend on your region. Terms are provider-specific, so read yours.

## Types and variants

| | Free tier | Paid tier |
|---|---|---|
| Limits | Typically lower, and they can change | Usually higher, tied to your account |
| Capacity | No guarantee | Higher limits, but check what the provider actually promises |
| Data terms | May allow use of your prompts to improve products | Can differ: one provider's paid terms do not use prompts to improve its products |
| Good for | Learning and prototypes | Real users and real data |

Providers also differ in how they count limits (fixed windows, sliding windows, per project or per key), so a limiter you write is an approximation of what the provider enforces.

**Check the source, not a blog post.** Open the provider's own rate-limit page, pricing page and terms page, and look at the limits shown for your account. Note the date you checked, and expect it to change.

## Worked example

You write a client with a limit of 3 requests per 60 000 ms (a toy number, not any provider's). Requests were sent at 0, 10 000 and 20 000 ms.

- At 30 000 ms all three are still inside the window, so you are at the limit and must wait.
- The oldest request leaves the window at 0 + 60 000 = 60 000 ms, so you wait 30 000 ms more.
- At exactly 60 000 ms the request from time 0 is 60 000 ms old, which is no longer less than the window, so you may send.

Then a call fails with 503. With a base wait of 1 000 ms, doubling, a cap of 8 000 ms and at most 5 retries, the waits are:

```text
retry 0: 1000   retry 1: 2000   retry 2: 4000   retry 3: 8000   retry 4: 8000 (capped)
total waiting: 23000 ms
```

If the response carries a `Retry-After`, you use that instead. If it were a 401, you would not retry at all.

## Common mistakes

- **Pasting real customer data into a free tier** because the demo worked. Use fake or public sample data until you have read the data-use terms.
- **Putting a key in browser or mobile code, or committing it to git.** Call the provider from your own server and keep the key in an environment variable or secrets manager. If a key leaks, replace it at once. OpenAI's key-safety guide also recommends a separate key per team member and keys that expire.
- **Retrying in a tight loop.** That wastes quota and can get you throttled harder.
- **Retrying everything.** Only retry failures that can plausibly succeed, and only a limited number of times.
- **Hard-coding a model name, base URL and key everywhere.** Free tiers change, so keep them in configuration and make switching cheap.
- **Building production on a free tier** with no fallback.

## Key takeaways

- A free tier trades money for limits, data terms and no guarantees. Read the provider's own pages, because they change.
- A request must fit under every limit (requests, tokens, daily caps). On a 429, wait, back off, and slow down; follow any retry delay the server gives.
- Retry only errors that can succeed, with a cap and a limited number of attempts.
- Keep keys on a server, out of git and out of client code, and use non-sensitive data on free tiers.
