import { describe, expect, it } from "vitest";
import { DOCS, IMPORTERS, SOURCES, availableSources, listOf, plannedSources } from "./catalog";

describe("listOf", () => {
  it("joins names in English", () => {
    expect(listOf([])).toBe("");
    expect(listOf(["WowUp"])).toBe("WowUp");
    expect(listOf(["WowUp", "WowUp-CF"], "or")).toBe("WowUp or WowUp-CF");
    expect(listOf(["A", "B", "C"])).toBe("A, B and C");
  });
});

describe("catalog", () => {
  it("splits every source into available or planned", () => {
    expect(availableSources.length + plannedSources.length).toBe(SOURCES.length);
    expect(availableSources.length).toBeGreaterThan(0);
  });

  it("has unique names and element symbols", () => {
    const names = [...SOURCES.map((s) => s.name), ...IMPORTERS.map((i) => i.name)];
    expect(new Set(names).size).toBe(names.length);
    const symbols = SOURCES.map((s) => s.symbol);
    expect(new Set(symbols).size).toBe(symbols.length);
    for (const symbol of symbols) expect(symbol).toMatch(/^[A-Z][a-z]$/);
  });

  it("links to the player guide", () => {
    for (const url of Object.values(DOCS)) expect(url).toMatch(/^https:\/\/docs\.addonium\.app\//);
  });
});
