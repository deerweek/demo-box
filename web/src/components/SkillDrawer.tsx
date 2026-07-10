import { LibraryBig, X } from "lucide-react";
import { filterSkills } from "../lib/skills";
import type { Skill } from "../lib/types";
import { SkillCard } from "./SkillCard";

type SkillDrawerProps = {
  open: boolean;
  skills: Skill[];
  installedSkillIds: string[];
  query: string;
  onQueryChange: (value: string) => void;
  onToggleSkill: (skillId: string) => void;
  onClose: () => void;
};

export function SkillDrawer({
  open,
  skills,
  installedSkillIds,
  query,
  onQueryChange,
  onToggleSkill,
  onClose
}: SkillDrawerProps) {
  const filteredSkills = filterSkills(skills, query);

  return (
    <div className={`drawer-shell${open ? " drawer-shell--open" : ""}`} aria-hidden={!open}>
      <button className="drawer-backdrop" onClick={onClose} type="button" />
      <aside className="drawer-panel">
        <div className="drawer-header">
          <div>
            <div className="eyebrow">
              <LibraryBig size={15} />
              <span>精选能力库</span>
            </div>
            <h2>把能力留在次级区，把结果台留给主舞台。</h2>
          </div>
          <button className="icon-button" onClick={onClose} type="button" aria-label="关闭能力库">
            <X size={18} />
          </button>
        </div>

        <input
          className="drawer-search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="按名称、标签或分类搜索"
        />

        <div className="drawer-grid">
          {filteredSkills.map((skill) => (
            <SkillCard
              installed={installedSkillIds.includes(skill.id)}
              key={skill.id}
              onToggle={onToggleSkill}
              skill={skill}
            />
          ))}
        </div>
      </aside>
    </div>
  );
}
