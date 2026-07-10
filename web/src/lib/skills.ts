import type { Skill } from "./types";

export function filterSkills(skills: Skill[], query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return skills;
  }

  return skills.filter((skill) => {
    return [
      skill.name,
      skill.description,
      skill.category,
      ...skill.tags
    ].some((value) => value.toLowerCase().includes(normalized));
  });
}

export function partitionSkills(skills: Skill[], installedSkillIds: string[]) {
  const installedSet = new Set(installedSkillIds);
  const installed: Skill[] = [];
  const available: Skill[] = [];

  for (const skill of skills) {
    if (installedSet.has(skill.id)) {
      installed.push(skill);
    } else {
      available.push(skill);
    }
  }

  return { installed, available };
}
