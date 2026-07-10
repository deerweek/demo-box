import { describe, expect, it } from "vitest";
import { appendPromptHistory, readBoxStorage, toggleInstalledSkill } from "./storage";

describe("storage helpers", () => {
  it("falls back to defaults when data is missing", () => {
    const value = readBoxStorage({
      getItem() {
        return null;
      }
    });

    expect(value.installedSkillIds).toEqual(["web-fetch", "github-research"]);
  });

  it("keeps prompt history unique and capped", () => {
    const updated = appendPromptHistory(["a", "b", "c"], "b");
    expect(updated[0]).toBe("b");
    expect(updated).toHaveLength(3);
  });

  it("toggles skills in and out of the installed list", () => {
    expect(toggleInstalledSkill(["web-fetch"], "city-briefing")).toEqual(["web-fetch", "city-briefing"]);
    expect(toggleInstalledSkill(["web-fetch"], "web-fetch")).toEqual([]);
  });
});
