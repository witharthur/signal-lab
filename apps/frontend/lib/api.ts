import type {
  HealthStatus,
  ScenarioRun,
  ScenarioRunResult,
  ScenarioType,
} from "@/lib/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3001";

export async function getHealthStatus(): Promise<HealthStatus> {
  return request<HealthStatus>("/api/health");
}

export async function getScenarioRuns(limit = 20): Promise<ScenarioRun[]> {
  return request<ScenarioRun[]>(`/api/scenarios/runs?limit=${limit}`);
}

export async function runScenario(input: {
  type: ScenarioType;
  name?: string;
}): Promise<ScenarioRunResult> {
  return request<ScenarioRunResult>("/api/scenarios/run", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const isJson = response.headers
    .get("content-type")
    ?.includes("application/json");
  const payload = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    throw new Error(extractMessage(payload));
  }

  return payload as T;
}

function extractMessage(payload: unknown): string {
  if (typeof payload === "string") {
    return payload;
  }

  if (
    typeof payload === "object" &&
    payload !== null &&
    "message" in payload
  ) {
    const message = payload.message;

    if (Array.isArray(message)) {
      return message.join(", ");
    }

    if (typeof message === "string") {
      return message;
    }
  }

  return "Произошла неизвестная ошибка.";
}
