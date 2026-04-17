export type ScenarioType =
  | "success"
  | "validation_error"
  | "system_error"
  | "slow_request"
  | "teapot";

export type ScenarioStatus = "running" | "completed" | "error" | "teapot";

export type ScenarioRun = {
  id: string;
  type: ScenarioType;
  name: string | null;
  status: ScenarioStatus;
  duration: number | null;
  error: string | null;
  createdAt: string;
};

export type ScenarioRunResult = {
  id: string;
  status: string;
  duration: number;
  signal?: number;
  message?: string;
};

export type HealthStatus = {
  status: string;
  timestamp: string;
};
