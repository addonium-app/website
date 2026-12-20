import { describe, expect, it } from "vitest";
import { DOCS, GAME_VERSIONS, IMPORTERS, SOURCES, availableSources, listOf, plannedSources } from "./catalog";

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

  it("has unique names", () => {
    const names = [...SOURCES.map((s) => s.name), ...IMPORTERS.map((i) => i.name)];
    expect(new Set(names).size).toBe(names.length);
  });

  it("draws each source as a different real element", () => {
    for (const s of SOURCES) expect(ELEMENTS[s.number - 1], s.name).toBe(s.symbol);
    const numbers = SOURCES.map((s) => s.number);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it("lists game versions, Retail first", () => {
    expect(GAME_VERSIONS[0]).toBe("Retail");
    expect(new Set(GAME_VERSIONS).size).toBe(GAME_VERSIONS.length);
  });

  it("links to the player guide", () => {
    for (const url of Object.values(DOCS)) expect(url).toMatch(/^https:\/\/docs\.addonium\.app\//);
  });
});

// Symbols of elements 1 to 118, in order.
const ELEMENTS = `H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn
Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu
Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm
Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og`.split(/\s+/);
