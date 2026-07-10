const STORAGE_KEY = "box:v1:preferences";
const STORAGE_VERSION = 1;

type BoxStorage = {
  version: number;
  installedSkillIds: string[];
  promptHistory: string[];
};

const DEFAULT_STORAGE: BoxStorage = {
  version: STORAGE_VERSION,
  installedSkillIds: ["web-fetch", "github-research"],
  promptHistory: []
};

export function readBoxStorage(storage: Pick<Storage, "getItem"> | undefined): BoxStorage {
  if (!storage) {
    return DEFAULT_STORAGE;
  }

  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) {
    return DEFAULT_STORAGE;
  }

  try {
    const parsed = JSON.parse(raw) as Partial<BoxStorage>;
    if (parsed.version !== STORAGE_VERSION) {
      return DEFAULT_STORAGE;
    }

    return {
      version: STORAGE_VERSION,
      installedSkillIds: Array.isArray(parsed.installedSkillIds) ? parsed.installedSkillIds : DEFAULT_STORAGE.installedSkillIds,
      promptHistory: Array.isArray(parsed.promptHistory) ? parsed.promptHistory.slice(0, 8) : DEFAULT_STORAGE.promptHistory
    };
  } catch {
    return DEFAULT_STORAGE;
  }
}

export function writeBoxStorage(
  storage: Pick<Storage, "setItem"> | undefined,
  value: BoxStorage
) {
  if (!storage) {
    return;
  }

  storage.setItem(STORAGE_KEY, JSON.stringify({
    version: STORAGE_VERSION,
    installedSkillIds: value.installedSkillIds,
    promptHistory: value.promptHistory.slice(0, 8)
  }));
}

export function appendPromptHistory(history: string[], prompt: string) {
  const trimmed = prompt.trim();
  if (!trimmed) {
    return history;
  }

  return [trimmed, ...history.filter((entry) => entry !== trimmed)].slice(0, 8);
}

export function toggleInstalledSkill(current: string[], skillId: string) {
  return current.includes(skillId)
    ? current.filter((entry) => entry !== skillId)
    : [...current, skillId];
}
