import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, answerQuestion, getProfile } from "@/lib/api";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("api client", () => {
  it("calls relative URLs with same-origin credentials", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ correct: true, xp_gained: 10, hearts: 5, out_of_hearts: false, concept_completed: false }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await answerQuestion("tokenization", "q-1", 1);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/concepts/tokenization/answer");
    expect(init.credentials).toBe("same-origin");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({ question_id: "q-1", answer: 1 });
  });

  it("throws ApiError with status and detail", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ detail: "out_of_hearts" }, 409)));

    const error = await answerQuestion("c", "q", 0).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, detail: "out_of_hearts" });
  });

  it("turns network failures into an ApiError with status 0", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("failed")));
    await expect(getProfile()).rejects.toMatchObject({ status: 0 });
  });
});
