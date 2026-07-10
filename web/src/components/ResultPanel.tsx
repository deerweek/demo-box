import { AlertTriangle, CheckCircle2, LoaderCircle, RotateCcw, Sparkles } from "lucide-react";
import { runtimeLabel } from "../lib/runtime";
import type { RunResponse, Skill, StreamEvent, SurfaceState } from "../lib/types";

type ResultPanelProps = {
  state: SurfaceState;
  onReconnect: () => void;
  onInstallRecommended: () => void;
};

export function ResultPanel({ state, onReconnect, onInstallRecommended }: ResultPanelProps) {
  const health = state.status === "idle" || state.status === "streaming" || state.status === "completed"
    ? state.health
    : state.status === "failed"
      ? state.health
      : undefined;

  return (
    <section className="result-stage">
      <div className="result-stage__header">
        <div>
          <p className="panel-label">Live Result Stage</p>
          <h2>结果台</h2>
        </div>
        <div className="stage-pill">{runtimeLabel(health)}</div>
      </div>

      {state.status === "booting" ? (
        <div className="state-card state-card--booting">
          <LoaderCircle className="spin" size={20} />
          <div>
            <h3>正在连接本地运行时</h3>
            <p>先确认服务是否在线，再决定是否允许执行按钮进入可用态。</p>
          </div>
        </div>
      ) : null}

      {state.status === "runtime_unavailable" ? (
        <div className="state-card state-card--warning">
          <div className="state-card__icon">
            <AlertTriangle size={18} />
          </div>
          <div className="state-card__body">
            <h3>本地运行时当前没有连上</h3>
            <p>{state.message}</p>
            <button className="ghost-button ghost-button--strong" onClick={onReconnect} type="button">
              <RotateCcw size={15} />
              <span>重新连接</span>
            </button>
          </div>
        </div>
      ) : null}

      {state.status === "idle" ? (
        <div className="state-card state-card--idle">
          <div className="state-card__icon">
            <Sparkles size={18} />
          </div>
          <div className="state-card__body">
            <h3>等待下一次请求</h3>
            <p>结果台会按“收到请求、匹配能力、选择工具、生成结果”的节奏逐步展开，而不是一口气吐出 JSON。</p>
          </div>
        </div>
      ) : null}

      {state.status === "streaming" || state.status === "completed" || state.status === "failed" ? (
        <div className="timeline-shell">
          <div className="timeline-header">
            <span className="timeline-header__prompt">{state.prompt}</span>
            {state.status === "streaming" ? (
              <span className="timeline-header__badge">执行中</span>
            ) : state.status === "completed" ? (
              <span className="timeline-header__badge timeline-header__badge--success">结果已就绪</span>
            ) : (
              <span className="timeline-header__badge timeline-header__badge--danger">执行失败</span>
            )}
          </div>

          <ol className="timeline-list">
            {state.events.map((event, index) => (
              <li className={`timeline-event timeline-event--${event.type}`} key={`${event.requestId}-${event.phase}-${index}`}>
                <div className="timeline-event__line" />
                <div className="timeline-event__dot" />
                <div className="timeline-event__card">
                  <div className="timeline-event__meta">
                    <span>{phaseLabel(event.phase)}</span>
                    {event.skill ? <span>{event.skill.name}</span> : null}
                    {event.tool ? <span>{event.tool.name}</span> : null}
                  </div>
                  <strong>{event.message}</strong>
                  {event.summary ? <p>{event.summary}</p> : null}
                </div>
              </li>
            ))}
          </ol>

          {state.status === "completed" ? (
            <FinalArtifact result={state.result} onInstallRecommended={onInstallRecommended} />
          ) : null}

          {state.status === "failed" ? (
            <div className="artifact-shell artifact-shell--danger">
              <div className="artifact-shell__header">
                <AlertTriangle size={18} />
                <div>
                  <strong>{state.error.code}</strong>
                  <p>{state.error.message}</p>
                </div>
              </div>
              <p className="artifact-shell__note">
                {state.error.retryable ? "这个错误可以重试，通常是本地运行时断开或执行链路被中断。" : "这个错误更像输入、能力匹配或配置问题。"}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function FinalArtifact({
  result,
  onInstallRecommended
}: {
  result: RunResponse;
  onInstallRecommended: () => void;
}) {
  if (result.status === "recommendation") {
    return (
      <div className="artifact-shell">
        <div className="artifact-shell__header">
          <Sparkles size={18} />
          <div>
            <strong>{result.recommendation.skill.name}</strong>
            <p>{result.recommendation.reason}</p>
          </div>
          <button className="artifact-action" onClick={onInstallRecommended} type="button">
            一键挂载并重跑
          </button>
        </div>

        <div className="artifact-grid">
          <div className="artifact-block">
            <span>能力简介</span>
            <p>{result.recommendation.skill.description}</p>
          </div>
          {result.recommendation.params ? (
            <details className="artifact-block artifact-block--details">
              <summary>查看提取参数</summary>
              <pre>{formatJSON(result.recommendation.params)}</pre>
            </details>
          ) : null}
        </div>
      </div>
    );
  }

  if (result.status === "executed") {
    return (
      <div className="artifact-shell">
        <div className="artifact-shell__header">
          <CheckCircle2 size={18} />
          <div>
            <strong>{result.executed.skill.name}</strong>
            <p>{result.executed.toolCall.reason ?? "执行已经完成。"}</p>
          </div>
          <span className="artifact-badge">{result.executed.durationMs} ms</span>
        </div>

        {renderResultBody(result.executed.skill, result.executed.result)}

        <details className="artifact-block artifact-block--details">
          <summary>查看原始明细</summary>
          <div className="artifact-details">
            <div>
              <span>调用参数</span>
              <pre>{formatJSON(result.executed.toolCall.arguments)}</pre>
            </div>
            <div>
              <span>返回载荷</span>
              <pre>{formatJSON(result.executed.result)}</pre>
            </div>
          </div>
        </details>
      </div>
    );
  }

  return null;
}

function renderResultBody(skill: Skill, result: unknown) {
  const payload = isRecord(result) ? result : {};

  switch (skill.id) {
    case "web-fetch":
      return (
        <div className="artifact-grid">
          <div className="artifact-block">
            <span>{stringOrFallback(payload.title, "摘要")}</span>
            <p>{stringOrFallback(payload.summary, "本地 demo 已经为你生成了一份可继续行动的简报。")}</p>
          </div>
          <div className="artifact-block">
            <span>要点</span>
            <ul>
              {arrayOfStrings(payload.keyPoints).map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </div>
        </div>
      );
    case "github-research":
      return (
        <div className="artifact-grid">
          {Object.entries(isRecord(payload.snapshot) ? payload.snapshot : {}).map(([key, value]) => (
            <div className="artifact-block" key={key}>
              <span>{labelForSnapshotKey(key)}</span>
              <p>{typeof value === "string" ? value : "—"}</p>
            </div>
          ))}
        </div>
      );
    case "city-briefing":
      return (
        <div className="artifact-grid">
          {arrayOfRecords(payload.plan).map((entry, index) => (
            <div className="artifact-block" key={`${entry.slot ?? index}`}>
              <span>{stringOrFallback(entry.slot, "行程段")}</span>
              <p>{stringOrFallback(entry.idea, "已生成建议。")}</p>
            </div>
          ))}
          {typeof payload.forecast === "string" ? (
            <div className="artifact-block">
              <span>天气</span>
              <p>{payload.forecast}</p>
            </div>
          ) : null}
        </div>
      );
    case "calendar-planner":
      return (
        <div className="artifact-grid">
          {arrayOfRecords(payload.agenda ?? payload.blocks).map((entry, index) => (
            <div className="artifact-block" key={`${entry.time ?? index}`}>
              <span>{stringOrFallback(entry.time, "时间段")}</span>
              <p>{stringOrFallback(entry.item ?? entry.focus, "已生成建议。")}</p>
            </div>
          ))}
        </div>
      );
    default:
      return (
        <div className="artifact-block">
          <span>结果摘要</span>
          <p>本地 demo 已完成这次执行。</p>
        </div>
      );
  }
}

function phaseLabel(phase: string) {
  const labels: Record<string, string> = {
    received: "请求已进入",
    routing: "意图路由",
    skill_matched: "匹配能力",
    tool_selected: "选择工具",
    executing: "正在执行",
    completed: "结果完成",
    recommendation: "建议挂载",
    failed: "执行失败"
  };

  return labels[phase] ?? phase;
}

function labelForSnapshotKey(key: string) {
  const labels: Record<string, string> = {
    focus: "当前主线",
    readme: "入口判断",
    recentWork: "近期工作"
  };

  return labels[key] ?? key;
}

function formatJSON(value: unknown) {
  return JSON.stringify(value, null, 2);
}

function stringOrFallback(value: unknown, fallback: string) {
  return typeof value === "string" && value ? value : fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function arrayOfStrings(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((entry): entry is string => typeof entry === "string");
}

function arrayOfRecords(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((entry): entry is Record<string, unknown> => isRecord(entry));
}
