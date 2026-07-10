import { describe, expect, it } from "vitest";
import { filterSkills, partitionSkills } from "./skills";
import type { Skill } from "./types";

const skills: Skill[] = [
  {
    id: "web-fetch",
    name: "Web Fetch",
    description: "Research on the web",
    category: "Research",
    icon: "globe",
    mcpUrl: "/mcp/web-fetch",
    transport: "streamable-http",
    tags: ["research", "summary"],
    enabled: true
  },
  {
    id: "city-briefing",
    name: "City Briefing",
    description: "Travel notes",
    category: "Travel",
    icon: "map",
    mcpUrl: "/mcp/city-briefing",
    transport: "streamable-http",
    tags: ["travel", "weather"],
    enabled: true
  }
];

describe("skill helpers", () => {
  it("filters by multiple visible fields", () => {
    expect(filterSkills(skills, "travel")).toHaveLength(1);
    expect(filterSkills(skills, "web")).toHaveLength(1);
  });

  it("partitions installed and available skills", () => {
    const { installed, available } = partitionSkills(skills, ["city-briefing"]);
    expect(installed).toHaveLength(1);
    expect(available).toHaveLength(1);
  });
});
