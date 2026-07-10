import {
  Boxes,
  CheckCircle2,
  LibraryBig,
  LoaderCircle,
  Orbit,
  Workflow
} from "lucide-react";
import {
  startTransition,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState
} from "react";
import { CommandComposer } from "./components/CommandComposer";
import { ResultPanel } from "./components/ResultPanel";
import { SkillDrawer } from "./components/SkillDrawer";
import { fetchHealth, fetchSkills, streamIntent } from "./lib/api";
import { partitionSkills } from "./lib/skills";
import {
  applyStreamEvent,
  createBootingState,
  createIdleState,
  createStreamingState,
  createUnavailableState,
  isActionable,
  runtimeLabel
} from "./lib/runtime";
import { appendPromptHistory, readBoxStorage, toggleInstalledSkill, writeBoxStorage } from "./lib/storage";
import type { HealthResponse, Skill, StreamEvent, SurfaceState } from "./lib/types";

const HEALTH_POLL_INTERVAL = 5000;

export default function App() {
  const [surfaceState, setSurfaceState] = useState<SurfaceState>(() => createBootingState());
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [prompt, setPrompt] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [skillsQuery, setSkillsQuery] = useState("");
  const [boxStorage, setBoxStorage] = useState(() =>
    readBoxStorage(typeof window !== "undefined" ? window.localStorage : undefined)
  );
  const streamControllerRef = useRef<AbortController | null>(null);

  const installedSkills = useMemo(
    () => partitionSkills(skills, boxStorage.installedSkillIds).installed,
    [boxStorage.installedSkillIds, skills]
  );

  useEffect(() => {
    writeBoxStorage(typeof window !== "undefined" ? window.localStorage : undefined, boxStorage);
  }, [boxStorage]);

  useEffect(() => {
    return () => {
      streamControllerRef.current?.abort();
    };
  }, []);

  const reconnectRuntime = useEffectEvent(async () => {
    try {
      const [nextHealth, nextSkills] = await Promise.all([fetchHealth(), fetchSkills()]);
      startTransition(() => {
        setHealth(nextHealth);
        setSkills(nextSkills);
        setSurfaceState((current) =>
          current.status === "streaming" || current.status === "completed" || current.status === "failed"
            ? current
            : createIdleState(nextHealth)
        );
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "本地运行时当前不可用。";
      startTransition(() => {
        setSurfaceState((current) =>
          current.status === "streaming" ? current : createUnavailableState(message)
        );
      });
    }
  });

  useEffect(() => {
    void reconnectRuntime();
  }, [reconnectRuntime]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      if (surfaceState.status === "streaming") {
        return;
      }
      void reconnectRuntime();
    }, HEALTH_POLL_INTERVAL);

    return () => window.clearInterval(interval);
  }, [reconnectRuntime, surfaceState.status]);

  async function executeIntent(nextPrompt: string, overrideInstalledSkillIds?: string[]) {
    const trimmedPrompt = nextPrompt.trim();
    if (!trimmedPrompt || !health || !isActionable(surfaceState)) {
      return;
    }

    streamControllerRef.current?.abort();
    const controller = new AbortController();
    streamControllerRef.current = controller;

    startTransition(() => {
      setDrawerOpen(false);
      setSurfaceState(createStreamingState(health, trimmedPrompt));
    });

    try {
      await streamIntent(
        {
          prompt: trimmedPrompt,
          installedSkillIds: overrideInstalledSkillIds ?? boxStorage.installedSkillIds,
          locale: typeof navigator !== "undefined" ? navigator.language : "zh-CN"
        },
        {
          signal: controller.signal,
          onEvent: (event: StreamEvent) => {
            startTransition(() => {
              setSurfaceState((current) => applyStreamEvent(current, event, trimmedPrompt));
              if (event.phase === "completed" || event.phase === "recommendation") {
                setBoxStorage((current) => ({
                  ...current,
                  promptHistory: appendPromptHistory(current.promptHistory, trimmedPrompt)
                }));
              }
            });
          }
        }
      );
    } catch (error) {
      if (controller.signal.aborted) {
        return;
      }

      const message = error instanceof Error ? error.message : "本地运行时当前不可用。";
      startTransition(() => {
        setSurfaceState({
          status: "runtime_unavailable",
          message
        });
      });
    } finally {
      if (streamControllerRef.current === controller) {
        streamControllerRef.current = null;
      }
    }
  }

  function handleToggleSkill(skillId: string) {
    setBoxStorage((current) => ({
      ...current,
      installedSkillIds: toggleInstalledSkill(current.installedSkillIds, skillId)
    }));
  }

  function installRecommendedSkill() {
    if (surfaceState.status !== "completed" || surfaceState.result.status !== "recommendation") {
      return;
    }

    const skillId = surfaceState.result.recommendation.skill.id;
    const nextInstalledSkillIds = boxStorage.installedSkillIds.includes(skillId)
      ? boxStorage.installedSkillIds
      : [...boxStorage.installedSkillIds, skillId];

    setBoxStorage((current) => ({
      ...current,
      installedSkillIds: nextInstalledSkillIds
    }));

    void executeIntent(surfaceState.prompt, nextInstalledSkillIds);
  }

  const canExecute = health !== null && isActionable(surfaceState);
  const currentRuntimeLabel = runtimeLabel(health ?? undefined);
  const latestPromptHistory = boxStorage.promptHistory.slice(0, 4);

  return (
    <div className="page-shell">
      <div className="ambient ambient--left" />
      <div className="ambient ambient--right" />

      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark">
            <Boxes size={18} />
          </div>
          <div>
            <p>Box</p>
            <span>intent-driven local workspace</span>
          </div>
        </div>

        <div className="topbar-actions">
          <div className={`runtime-pill runtime-pill--${surfaceState.status}`}>
            {surfaceState.status === "booting" ? <LoaderCircle className="spin" size={14} /> : <Orbit size={14} />}
            <span>
              {surfaceState.status === "runtime_unavailable"
                ? "运行时未连接"
                : surfaceState.status === "streaming"
                  ? "本地执行中"
                  : currentRuntimeLabel}
            </span>
          </div>

          <button className="library-trigger" onClick={() => setDrawerOpen(true)} type="button">
            <LibraryBig size={15} />
            <span>能力库</span>
          </button>
        </div>
      </header>

      <main className="workspace-grid">
        <div className="workspace-grid__left">
          <CommandComposer
            prompt={prompt}
            onPromptChange={setPrompt}
            onSubmit={() => void executeIntent(prompt)}
            onOpenLibrary={() => setDrawerOpen(true)}
            disabled={!canExecute}
            isStreaming={surfaceState.status === "streaming"}
            installedCount={installedSkills.length}
            history={latestPromptHistory}
            onHistorySelect={(value) => {
              setPrompt(value);
              if (canExecute) {
                void executeIntent(value);
              }
            }}
          />

          <section className="installed-rail">
            <div className="installed-rail__header">
              <div>
                <p className="panel-label">Installed Rail</p>
                <h2>已挂载能力</h2>
              </div>
              <button className="ghost-button" onClick={() => setDrawerOpen(true)} type="button">
                <Workflow size={15} />
                <span>管理能力</span>
              </button>
            </div>

            <div className="installed-rail__list">
              {installedSkills.map((skill) => (
                <article className="installed-rail__item" key={skill.id}>
                  <div>
                    <strong>{skill.name}</strong>
                    <p>{skill.description}</p>
                  </div>
                  <span className="installed-rail__badge">
                    <CheckCircle2 size={14} />
                    <span>{skill.category}</span>
                  </span>
                </article>
              ))}
            </div>
          </section>
        </div>

        <div className="workspace-grid__right">
          <ResultPanel
            state={surfaceState}
            onReconnect={() => void reconnectRuntime()}
            onInstallRecommended={installRecommendedSkill}
          />
        </div>
      </main>

      <SkillDrawer
        open={drawerOpen}
        skills={skills}
        installedSkillIds={boxStorage.installedSkillIds}
        query={skillsQuery}
        onQueryChange={setSkillsQuery}
        onToggleSkill={handleToggleSkill}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
