import type { HealthResponse, RunResponse, Skill, StreamEvent } from "./types";

type RunIntentPayload = {
  prompt: string;
  installedSkillIds: string[];
  locale: string;
};

export async function fetchHealth(signal?: AbortSignal) {
  let response: Response;
  try {
    response = await fetch("/api/health", { signal });
  } catch (error) {
    throw normalizeRuntimeError(error);
  }
  if (!response.ok) {
    throw new Error("本地运行时当前不可用。");
  }
  return response.json() as Promise<HealthResponse>;
}

export async function fetchSkills(signal?: AbortSignal) {
  let response: Response;
  try {
    response = await fetch("/api/skills", { signal });
  } catch (error) {
    throw normalizeRuntimeError(error);
  }
  if (!response.ok) {
    throw new Error("精选能力列表暂时加载失败。");
  }
  return response.json() as Promise<Skill[]>;
}

export async function runIntent(payload: RunIntentPayload) {
  let response: Response;
  try {
    response = await fetch("/api/intent/run", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
  } catch (error) {
    throw normalizeRuntimeError(error);
  }

  const data = (await response.json()) as RunResponse;
  if (!response.ok && data.status !== "error") {
    throw new Error("本地运行时返回了无法识别的响应。");
  }
  return data;
}

export async function streamIntent(
  payload: RunIntentPayload,
  options: {
    signal?: AbortSignal;
    onEvent: (event: StreamEvent) => void;
  }
) {
  let response: Response;
  try {
    response = await fetch("/api/intent/run-stream", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload),
      signal: options.signal
    });
  } catch (error) {
    throw normalizeRuntimeError(error);
  }

  if (!response.ok) {
    throw new Error("本地运行时当前不可用。");
  }
  if (!response.body) {
    throw new Error("流式执行未返回可读取的数据流。");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";

    for (const frame of frames) {
      const event = parseEventFrame(frame);
      if (!event) {
        continue;
      }
      options.onEvent(event);
    }
  }

  if (buffer.trim()) {
    const trailing = parseEventFrame(buffer);
    if (trailing) {
      options.onEvent(trailing);
    }
  }
}

function parseEventFrame(frame: string) {
  const data = frame
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5).trim())
    .join("");

  if (!data) {
    return null;
  }

  return JSON.parse(data) as StreamEvent;
}

function normalizeRuntimeError(error: unknown) {
  if (error instanceof Error && error.name === "AbortError") {
    return error;
  }
  return new Error("本地运行时当前没有连上。");
}
