import {
  CalendarDays,
  Check,
  GitBranch,
  Globe,
  MapPinned,
  PlugZap,
  Plus
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Skill } from "../lib/types";

const ICONS: Record<string, LucideIcon> = {
  branch: GitBranch,
  calendar: CalendarDays,
  globe: Globe,
  map: MapPinned
};

type SkillCardProps = {
  skill: Skill;
  installed: boolean;
  onToggle: (skillId: string) => void;
};

export function SkillCard({ skill, installed, onToggle }: SkillCardProps) {
  const Icon = ICONS[skill.icon] ?? PlugZap;

  return (
    <article className="library-card">
      <div className="library-card__icon">
        <Icon size={17} strokeWidth={2.1} />
      </div>
      <div className="library-card__body">
        <div className="library-card__row">
          <div>
            <h3>{skill.name}</h3>
            <p>{skill.description}</p>
          </div>
          <button
            className={`library-card__toggle${installed ? " library-card__toggle--installed" : ""}`}
            onClick={() => onToggle(skill.id)}
            type="button"
          >
            {installed ? <Check size={14} /> : <Plus size={14} />}
            <span>{installed ? "已挂载" : "挂载"}</span>
          </button>
        </div>

        <div className="library-card__meta">
          <span>{skill.category}</span>
          <span>{skill.tags.slice(0, 2).join(" · ")}</span>
        </div>
      </div>
    </article>
  );
}
