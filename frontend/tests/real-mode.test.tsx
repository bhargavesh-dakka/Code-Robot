import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RealModePanel } from "@/components/RealModePanel";
import { LabView } from "@/components/LabView";
import { PROVIDERS, runRealMode } from "@/lib/realMode";
import type { Lab } from "@/lib/types";

const KEY = "sk-test-SECRET-123";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const okBody = { choices: [{ message: { content: "Hello from the model" } }] };

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("runRealMode", () => {
  it("calls the provider origin directly, never a relative or /api URL", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => jsonResponse(okBody));
    vi.stubGlobal("fetch", fetchMock);

    for (const provider of ["groq", "openai"] as const) {
      const text = await runRealMode(provider, KEY, "m", "hi");
      expect(text).toBe("Hello from the model");
    }

    const [groqCall, openaiCall] = fetchMock.mock.calls;
    expect(groqCall[0]).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(openaiCall[0]).toBe("https://api.openai.com/v1/chat/completions");
    for (const [url, init] of fetchMock.mock.calls) {
      expect(String(url)).toMatch(/^https:\/\//);
      expect(String(url)).not.toContain("/api/worlds");
      expect(init.credentials).toBe("omit");
      expect(init.method).toBe("POST");
      expect(init.headers.Authorization).toBe(`Bearer ${KEY}`);
      expect(JSON.parse(init.body)).toEqual({ model: "m", messages: [{ role: "user", content: "hi" }] });
    }
    expect(PROVIDERS.groq.defaultModel).toBe("openai/gpt-oss-20b");
    expect(PROVIDERS.openai.defaultModel).toBe("gpt-4o-mini");
  });

  it("includes the provider's error message on a 401", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: { message: "Invalid API Key" } }, 401)),
    );
    await expect(runRealMode("groq", KEY, "m", "hi")).rejects.toThrow(/401.*Invalid API Key/);
  });

  it("falls back to a readable message when the error has no body", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("nope", { status: 429 })));
    await expect(runRealMode("openai", KEY, "m", "hi")).rejects.toThrow(/rate limit/i);
  });

  it("turns a network/CORS TypeError into a friendly message without leaking the key", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const error = await runRealMode("groq", KEY, "m", "hi").catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(/could not reach groq/i);
    expect((error as Error).message).not.toContain(KEY);
  });
});

describe("RealModePanel", () => {
  it("is off by default and Run is disabled until key and prompt are present", async () => {
    const user = userEvent.setup();
    render(<RealModePanel promptTemplate="Explain tokens." />);

    expect(screen.getByRole("checkbox")).not.toBeChecked();
    expect(screen.queryByLabelText("API key")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /run with real model/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("checkbox"));
    const key = screen.getByLabelText("API key");
    expect(key).toHaveAttribute("type", "password");
    expect(key).toHaveAttribute("autocomplete", "off");
    expect(screen.getByTestId("real-mode-notice")).toHaveTextContent(/only to the provider/i);
    expect(screen.getByLabelText("Prompt")).toHaveValue("Explain tokens.");
    expect(screen.getByLabelText("Model")).toHaveValue("openai/gpt-oss-20b");

    const run = screen.getByRole("button", { name: /run with real model/i });
    expect(run).toBeDisabled();
    await user.type(key, KEY);
    expect(run).toBeEnabled();
    await user.clear(screen.getByLabelText("Prompt"));
    expect(run).toBeDisabled();
  });

  it("switching provider updates the default model", async () => {
    const user = userEvent.setup();
    render(<RealModePanel promptTemplate="p" />);
    await user.click(screen.getByRole("checkbox"));
    await user.selectOptions(screen.getByLabelText("Provider"), "openai");
    expect(screen.getByLabelText("Model")).toHaveValue("gpt-4o-mini");
  });

  it("sends the key only to the provider and never stores it", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(okBody));
    vi.stubGlobal("fetch", fetchMock);
    render(<RealModePanel promptTemplate="Explain tokens." />);

    await user.click(screen.getByRole("checkbox"));
    await user.type(screen.getByLabelText("API key"), KEY);
    await user.click(screen.getByRole("button", { name: /run with real model/i }));

    expect(await screen.findByText("Hello from the model")).toBeInTheDocument();
    expect(screen.getByTestId("real-mode-output")).toBeInTheDocument();

    for (const [url, init] of fetchMock.mock.calls) {
      const target = new URL(String(url), window.location.origin);
      if (target.origin === window.location.origin) {
        expect(JSON.stringify(init)).not.toContain(KEY);
        expect(String(url)).not.toContain(KEY);
      } else {
        expect(target.origin).toBe("https://api.groq.com");
      }
    }
    expect(fetchMock.mock.calls.every(([url]) => String(url).startsWith("https://api.groq.com/"))).toBe(
      true,
    );
    expect(JSON.stringify({ ...window.localStorage })).not.toContain(KEY);
    expect(JSON.stringify({ ...window.sessionStorage })).not.toContain(KEY);
    expect(document.cookie).not.toContain(KEY);
  });

  it("shows a readable error and no output when the provider rejects the key", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ error: { message: "Invalid API Key" } }, 401)),
    );
    render(<RealModePanel promptTemplate="p" />);
    await user.click(screen.getByRole("checkbox"));
    await user.type(screen.getByLabelText("API key"), KEY);
    await user.click(screen.getByRole("button", { name: /run with real model/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/Invalid API Key/);
    expect(screen.queryByTestId("real-mode-output")).not.toBeInTheDocument();
  });

  it("can cancel an in-flight request", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      ),
    );
    render(<RealModePanel promptTemplate="p" />);
    await user.click(screen.getByRole("checkbox"));
    await user.type(screen.getByLabelText("API key"), KEY);
    await user.click(screen.getByRole("button", { name: /run with real model/i }));
    await user.click(await screen.findByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.getByText(/request cancelled/i)).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /run with real model/i })).toBeEnabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("LabView real mode", () => {
  const base: Lab = {
    id: "l",
    title: "Lab",
    concept_id: "c",
    intro_md: "Intro",
    real_mode: null,
    sandbox: null,
    sandbox_completed: false,
    completed_step_ids: [],
    steps: [{ id: "s", prompt: "p", question: { id: "q", type: "fill_blank", prompt: "x ___" } }],
  };

  it("only shows the panel when the lab has a real_mode spec", () => {
    const { rerender } = render(<LabView lab={base} />);
    expect(screen.queryByText(/real mode/i)).not.toBeInTheDocument();
    rerender(<LabView lab={{ ...base, real_mode: { prompt_template: "Try me" } }} />);
    expect(screen.getByRole("heading", { name: /real mode/i })).toBeInTheDocument();
  });
});
