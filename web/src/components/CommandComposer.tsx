import { ArrowRight, LibraryBig, Search, Sparkles } from "lucide-react";

type CommandComposerProps = {
  prompt: string;
  onPromptChange: (value: string) => void;
  onSubmit: () => void;
  onOpenLibrary: () => void;
  disabled: boolean;
  isStreaming: boolean;
  installedCount: number;
  history: string[];
  onHistorySelect: (value: string) => void;
};

export function CommandComposer({
  prompt,
  onPromptChange,
  onSubmit,
  onOpenLibrary,
  disabled,
  isStreaming,
  installedCount,
  history,
  onHistorySelect
}: CommandComposerProps) {
  return (
    <section className="command-stage">
      <div className="stage-copy">
        <div className="eyebrow">
          <Sparkles size={15} />
          <span>本地工作台</span>
        </div>
        <h1>把一句话交给 Box，然后看它如何一步步把结果做出来。</h1>
        <p>
          这一版只做本地 demo，但运行时、状态流和结果反馈都按正式产品来处理，不再把错误伪装成“像是成功”。
        </p>
      </div>

      <form
        className={`composer-shell${disabled ? " composer-shell--disabled" : ""}`}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <div className="composer-leading">
          <Search size={18} />
        </div>
        <div className="composer-core">
          <label className="composer-label" htmlFor="box-prompt">
            用自然语言描述你想让 Box 做的事
          </label>
          <input
            id="box-prompt"
            className="composer-input"
            value={prompt}
            onChange={(event) => onPromptChange(event.target.value)}
            placeholder="比如：总结一个网页、看看某个 repo 最近在做什么、给我一份东京两天简报"
            disabled={disabled}
          />
        </div>
        <button className="composer-submit" type="submit" disabled={disabled || !prompt.trim()}>
          <span>{isStreaming ? "执行中" : "开始执行"}</span>
          <ArrowRight size={16} />
        </button>
      </form>

      <div className="stage-footer">
        <div className="footer-block">
          <span className="footer-label">已挂载能力</span>
          <strong>{installedCount}</strong>
        </div>
        <button className="ghost-button" onClick={onOpenLibrary} type="button">
          <LibraryBig size={15} />
          <span>打开能力库</span>
        </button>
      </div>

      {history.length > 0 ? (
        <div className="history-inline">
          <span className="history-inline__label">最近</span>
          {history.map((entry) => (
            <button key={entry} className="history-inline__item" onClick={() => onHistorySelect(entry)} type="button">
              {entry}
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}
