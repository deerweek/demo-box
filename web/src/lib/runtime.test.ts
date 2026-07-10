import { describe, expect, it } from "vitest";
import { applyStreamEvent, createBootingState, createIdleState, createStreamingState, createUnavailableState, isActionable, runtimeLabel } from "./runtime";
import type { HealthResponse, RunResponse, StreamEvent } from "./types";

const health: HealthResponse = {
  status: "ok",
  version: "0.1.0",
  provider: "stub",
  enabledSkillCount: 4,
  baseUrl: "http://127.0.0.1:8080",
  runtimeMode: "local-demo"
};

describe("runtime helpers", () => {
  it("creates stable primitive states", () => {
    expect(createBootingState().status).toBe("booting");
    expect(createUnavailableState("down").status).toBe("runtime_unavailable");
    expect(createIdleState(health).status).toBe("idle");
    expect(runtimeLabel(health)).toBe("本地 demo 运行时");
  });

  it("treats only ready-like states as actionable", () => {
    expect(isActionable(createIdleState(health))).toBe(true);
    expect(isActionable(createBootingState())).toBe(false);
  });

  it("promotes completed stream events into completed state", () => {
    const streaming = createStreamingState(health, "帮我看 repo");
    const event = completedEvent({
      status: "executed",
      requestId: "run_1",
      executed: {
        skill: { id: "github-research", name: "GitHub Research", description: "", category: "", icon: "", mcpUrl: "", transport: "", tags: [], enabled: true },
        toolCall: { name: "github.repo_snapshot", arguments: {} },
        result: {},
        durationMs: 12
      }
    });

    const next = applyStreamEvent(streaming, event, "帮我看 repo");
    expect(next.status).toBe("completed");
  });

  it("promotes failed events into failed state", () => {
    const streaming = createStreamingState(health, "帮我看 repo");
    const next = applyStreamEvent(streaming, {
      type: "error",
      phase: "failed",
      message: "执行失败",
      requestId: "run_2",
      error: {
        code: "TIMEOUT",
        message: "超时",
        retryable: true
      }
    }, "帮我看 repo");

    expect(next.status).toBe("failed");
  });
});

function completedEvent(payload: RunResponse): StreamEvent {
  return {
    type: "result",
    phase: "completed",
    message: "结果已生成",
    requestId: payload.requestId,
    payload
  };
}
