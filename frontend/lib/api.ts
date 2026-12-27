import type {
  Answer,
  AnswerResult,
  Boss,
  BossResult,
  Concept,
  Lab,
  LabStepResult,
  Placement,
  PlacementResult,
  Profile,
  World,
} from "./types";

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

function describeDetail(body: unknown, fallback: string): string {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) =>
          item && typeof item === "object" && "msg" in item
            ? String((item as { msg: unknown }).msg)
            : null,
        )
        .filter((msg): msg is string => msg !== null);
      if (messages.length > 0) return messages.join("; ");
    }
  }
  return fallback;
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: body === undefined ? "GET" : "POST",
      credentials: "same-origin",
      headers:
        body === undefined
          ? { Accept: "application/json" }
          : { Accept: "application/json", "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Could not reach the game server. Check your connection and try again.");
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      describeDetail(payload, `Request failed (${response.status})`),
    );
  }
  return payload as T;
}

const enc = encodeURIComponent;

export const getWorlds = () => request<World[]>("/api/worlds");
export const getProfile = () => request<Profile>("/api/profile");
export const getConcept = (id: string) => request<Concept>(`/api/concepts/${enc(id)}`);
export const answerQuestion = (conceptId: string, questionId: string, answer: Answer) =>
  request<AnswerResult>(`/api/concepts/${enc(conceptId)}/answer`, {
    question_id: questionId,
    answer,
  });
export const getBoss = (worldId: string) => request<Boss>(`/api/worlds/${enc(worldId)}/boss`);
export const submitBoss = (worldId: string, answers: Record<string, Answer>) =>
  request<BossResult>(`/api/worlds/${enc(worldId)}/boss`, { answers });
export const getLab = (id: string) => request<Lab>(`/api/labs/${enc(id)}`);
export const answerLabStep = (labId: string, stepId: string, answer: Answer) =>
  request<LabStepResult>(`/api/labs/${enc(labId)}/steps/${enc(stepId)}`, { answer });
export const getSandboxSolution = (labId: string) =>
  request<{ solution_code: string }>(`/api/labs/${enc(labId)}/sandbox/solution`);
export const completeSandbox = (labId: string) =>
  request<{ sandbox_completed: boolean; lab_completed: boolean }>(
    `/api/labs/${enc(labId)}/sandbox/complete`,
    {},
  );
export const getPlacement = () => request<Placement>("/api/placement");
export const submitPlacement = (answers: Record<string, Answer>) =>
  request<PlacementResult>("/api/placement", { answers });
