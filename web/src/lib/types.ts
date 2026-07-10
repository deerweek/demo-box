export type Skill = {
  id: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  mcpUrl: string;
  transport: string;
  tags: string[];
  enabled: boolean;
};

export type ToolCall = {
  name: string;
  arguments: Record<string, unknown>;
  reason?: string;
};

export type ExecutedRun = {
  skill: Skill;
  toolCall: ToolCall;
  result: Record<string, unknown> | unknown[];
  durationMs: number;
};

export type RecommendationRun = {
  skill: Skill;
  reason: string;
  params?: Record<string, unknown>;
};

export type ErrorRun = {
  code: string;
  message: string;
  retryable: boolean;
};

export type RunResponse =
  | {
      status: "executed";
      requestId: string;
      executed: ExecutedRun;
      recommendation?: never;
      error?: never;
    }
  | {
      status: "recommendation";
      requestId: string;
      executed?: never;
      recommendation: RecommendationRun;
      error?: never;
    }
  | {
      status: "error";
      requestId: string;
      executed?: never;
      recommendation?: never;
      error: ErrorRun;
    };

export type HealthResponse = {
  status: string;
  version: string;
  provider: string;
  enabledSkillCount: number;
  baseUrl: string;
  runtimeMode: "local-demo" | string;
};

export type StreamEvent = {
  type: "status" | "result" | "error";
  phase:
    | "received"
    | "routing"
    | "skill_matched"
    | "tool_selected"
    | "executing"
    | "completed"
    | "recommendation"
    | "failed"
    | string;
  message: string;
  requestId: string;
  skill?: Skill;
  tool?: ToolCall;
  summary?: string;
  payload?: RunResponse | Record<string, unknown> | unknown[] | null;
  error?: ErrorRun;
};

export type SurfaceState =
  | {
      status: "booting";
    }
  | {
      status: "runtime_unavailable";
      message: string;
    }
  | {
      status: "idle";
      health: HealthResponse;
    }
  | {
      status: "streaming";
      health: HealthResponse;
      prompt: string;
      requestId?: string;
      events: StreamEvent[];
    }
  | {
      status: "completed";
      health: HealthResponse;
      prompt: string;
      requestId: string;
      events: StreamEvent[];
      result: RunResponse;
    }
  | {
      status: "failed";
      health?: HealthResponse;
      prompt: string;
      requestId?: string;
      events: StreamEvent[];
      error: ErrorRun;
    };
