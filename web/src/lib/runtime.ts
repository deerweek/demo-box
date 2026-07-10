import type { ErrorRun, HealthResponse, RunResponse, StreamEvent, SurfaceState } from "./types";

export function createBootingState(): SurfaceState {
  return { status: "booting" };
}

export function createUnavailableState(message: string): SurfaceState {
  return {
    status: "runtime_unavailable",
    message
  };
}

export function createIdleState(health: HealthResponse): SurfaceState {
  return {
    status: "idle",
    health
  };
}

export function createStreamingState(health: HealthResponse, prompt: string): SurfaceState {
  return {
    status: "streaming",
    health,
    prompt,
    events: []
  };
}

export function applyStreamEvent(current: SurfaceState, event: StreamEvent, prompt: string): SurfaceState {
  const previousEvents = current.status === "streaming" || current.status === "completed" || current.status === "failed"
    ? current.events
    : [];
  const events = [...previousEvents, event];
  const health = current.status === "streaming" || current.status === "completed" || current.status === "idle"
    ? current.health
    : current.status === "failed"
      ? current.health
      : undefined;

  if (event.phase === "completed" || event.phase === "recommendation") {
    const result = event.payload;
    if (isRunResponse(result)) {
      return {
        status: "completed",
        health: health ?? fallbackHealth(),
        prompt,
        requestId: event.requestId,
        events,
        result
      };
    }
  }

  if (event.phase === "failed") {
    const payload = event.payload;
    const error = event.error ?? extractError(payload) ?? {
      code: "STREAM_ERROR",
      message: event.message,
      retryable: true
    };

    return {
      status: "failed",
      health,
      prompt,
      requestId: event.requestId,
      events,
      error
    };
  }

  return {
    status: "streaming",
    health: health ?? fallbackHealth(),
    prompt,
    requestId: event.requestId,
    events
  };
}

export function runtimeLabel(health?: HealthResponse) {
  if (health?.runtimeMode === "local-demo") {
    return "本地 demo 运行时";
  }
  return "本地运行时";
}

export function isActionable(state: SurfaceState) {
  return state.status === "idle" || state.status === "completed" || state.status === "failed";
}

function isRunResponse(value: unknown): value is RunResponse {
  if (!value || typeof value !== "object") {
    return false;
  }
  return "status" in value && "requestId" in value;
}

function extractError(value: unknown): ErrorRun | null {
  if (!value || typeof value !== "object" || !("error" in value)) {
    return null;
  }

  const error = (value as { error?: ErrorRun }).error;
  if (!error) {
    return null;
  }

  return error;
}

function fallbackHealth(): HealthResponse {
  return {
    status: "ok",
    version: "0.0.0",
    provider: "stub",
    enabledSkillCount: 0,
    baseUrl: "",
    runtimeMode: "local-demo"
  };
}
