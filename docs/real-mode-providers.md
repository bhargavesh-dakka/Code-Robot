# Real mode: provider feasibility (spike)

Spec rule: real mode runs **in the learner's browser, straight to the provider**, with the learner's own key.
The key is never sent to our server. A provider that cannot be called from a browser is dropped rather than proxied.

Checked 2026-12-25 with key-less requests from a non-allow-listed origin (`Origin: https://arcade.example`):
a CORS preflight (`OPTIONS`, `Access-Control-Request-Headers: content-type,authorization`) and an unauthenticated
`POST` with a fake key, to see whether the *actual* response carries CORS headers.

| Provider | Preflight | Actual (401) response | Free tier | Verdict |
|---|---|---|---|---|
| Groq (`api.groq.com/openai/v1`) | 204, `allow-origin: *`, allows `authorization` | `allow-origin: *` | Yes, no card (per third-party summaries of Groq's limits; verify on console.groq.com) | **Supported** |
| OpenAI (`api.openai.com/v1`) | 200, echoes origin, allows `authorization` | `allow-origin: *` | No (paid) | Supported (same OpenAI-compatible code path) |
| Anthropic (`api.anthropic.com/v1/messages`) | 200, `allow-origin: *`, allows `x-api-key`, `anthropic-version`, `anthropic-dangerous-direct-browser-access` | not tested | No (paid) | Possible later; different request shape, needs an opt-in header, not implemented |
| Google Gemini | 403 to key-less preflight and GET | n/a | Yes | Inconclusive without a key; not implemented |
| OpenRouter | 403 to key-less preflight | n/a | Some free models | Inconclusive without a key; not implemented |
| Mistral | 403 to key-less preflight | n/a | Yes | Inconclusive without a key; not implemented |

## Decision

Real mode ships for **Groq (free tier)** and **OpenAI**, both through the OpenAI-compatible
`POST {base}/chat/completions` endpoint called directly from the browser.

- Model ids change often (Groq retired several Llama models in 2026), so the model is an editable field with a default
  (`openai/gpt-oss-20b` for Groq, `gpt-4o-mini` for OpenAI) and API errors are shown to the learner verbatim.
- The key is held in React state only. Nothing is written to `localStorage`/cookies/our API.
- Only requests to the provider origin carry the key; a test asserts no request to our own origin contains it.
- Not verified here: an authenticated end-to-end call (no key was available). The unauthenticated checks above
  show the browser will be allowed to read provider responses; the authenticated path should be smoke-tested by a
  human with a real key before launch.
