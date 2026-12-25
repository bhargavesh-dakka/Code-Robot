/**
 * Opt-in "real mode": calls an OpenAI-compatible chat endpoint straight from the browser with
 * the learner's own key. Nothing here touches our server, and the key is never persisted.
 */

export type ProviderId = "groq" | "openai";

export interface ProviderInfo {
  label: string;
  baseUrl: string;
  defaultModel: string;
}

export const PROVIDERS: Record<ProviderId, ProviderInfo> = {
  groq: {
    label: "Groq (free tier)",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "openai/gpt-oss-20b",
  },
  openai: {
    label: "OpenAI (paid)",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
  },
};

export const PROVIDER_IDS = Object.keys(PROVIDERS) as ProviderId[];

function providerError(status: number, body: unknown, label: string): string {
  let message = "";
  if (body && typeof body === "object" && "error" in body) {
    const error = (body as { error: unknown }).error;
    if (typeof error === "string") message = error;
    else if (error && typeof error === "object" && "message" in error) {
      const text = (error as { message: unknown }).message;
      if (typeof text === "string") message = text;
    }
  }
  if (message) return `${label} returned an error (${status}): ${message}`;
  if (status === 401 || status === 403) {
    return `${label} rejected the API key (${status}). Check the key and try again.`;
  }
  if (status === 429) return `${label} rate limit reached (429). Wait a moment and try again.`;
  return `${label} returned an error (${status}).`;
}

export async function runRealMode(
  provider: ProviderId,
  apiKey: string,
  model: string,
  prompt: string,
  signal?: AbortSignal,
): Promise<string> {
  const info = PROVIDERS[provider];
  if (!info) throw new Error("Unknown provider.");
  const label = info.label.replace(/ \(.*\)$/, "");

  let response: Response;
  try {
    response = await fetch(`${info.baseUrl}/chat/completions`, {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, messages: [{ role: "user", content: prompt }] }),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("The request was cancelled.");
    }
    throw new Error(
      `Could not reach ${label}. Check your internet connection, or the provider may be blocking requests from the browser (CORS).`,
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) throw new Error(providerError(response.status, payload, label));

  const choices = (payload as { choices?: { message?: { content?: unknown } }[] } | null)?.choices;
  const content = choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new Error(`${label} returned an unexpected response with no message.`);
  }
  return content;
}
