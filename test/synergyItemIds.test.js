import { describe, expect, it } from "vitest";
import { deriveSynergyItemIds } from "../js/core.js";

describe("deriveSynergyItemIds", () => {
  it("returns the other items in a matching evolution recipe", () => {
    expect(deriveSynergyItemIds("weapon:cs", "40k")).toEqual([
      "passive:tm",
      "weapon:ec",
    ]);
  });

  it("limits passive partners to the active universe", () => {
    const partners = deriveSynergyItemIds("passive:wd", "40k");

    expect(partners).toContain("weapon:se");
    expect(partners).not.toContain("weapon:rg");
  });

  it("excludes grant and grant-evolved weapons from synergy partners", () => {
    expect(deriveSynergyItemIds("weapon:at", "40k")).toEqual([]);
    expect(deriveSynergyItemIds("weapon:rl", "40k")).toEqual([]);
    expect(deriveSynergyItemIds("weapon:ex", "aos")).toEqual([]);
    expect(deriveSynergyItemIds("weapon:ap", "aos")).toEqual([]);
  });
});