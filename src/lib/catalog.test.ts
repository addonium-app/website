import { describe, expect, it } from "vitest";
import {
  DOCS,
  FEATURES,
  GAME_VERSIONS,
  IMPORTERS,
  SOURCES,
  catalogFor,
  compareVersions,
  listOf,
  ships,
} from "./catalog";

describe("listOf", () => {
  it("joins names in English", () => {
    expect(listOf([])).toBe("");
    expect(listOf(["WowUp"])).toBe("WowUp");
    expect(listOf(["WowUp", "WowUp-CF"], "or")).toBe("WowUp or WowUp-CF");
    expect(listOf(["A", "B", "C"])).toBe("A, B and C");
  });
});

describe("compareVersions", () => {
  it("compares numerically, part by part", () => {
    expect(compareVersions("0.1.2", "0.1.2")).toBe(0);
    expect(compareVersions("0.1.10", "0.1.9")).toBeGreaterThan(0);
    expect(compareVersions("0.2.0", "0.1.3")).toBeGreaterThan(0);
    expect(compareVersions("0.1.2", "0.1.3")).toBeLessThan(0);
    expect(compareVersions("1.0", "1.0.0")).toBe(0);
    expect(compareVersions("0.1.3-beta.1", "0.1.3")).toBe(0);
  });
});

describe("ships", () => {
  it("counts an item from its first release on", () => {
    expect(ships({ since: "0.1.3" }, "0.1.2")).toBe(false);
    expect(ships({ since: "0.1.3" }, "0.1.3")).toBe(true);
    expect(ships({ since: "0.1.3" }, "0.2.0")).toBe(true);
  });

  it("never counts an item that has no release", () => {
    expect(ships({}, "9.9.9")).toBe(false);
    expect(ships({}, null)).toBe(false);
  });

  it("describes the coming build when nothing is published", () => {
    expect(ships({ since: "0.1.3" }, null)).toBe(true);
  });
});

describe("catalogFor", () => {
  it("matches what Addonium 0.1.2 shipped", () => {
    const c = catalogFor("0.1.2");
    expect(c.availableSources.map((s) => s.name)).toEqual([
      "CurseForge",
      "Wago Addons",
      "WoWInterface",
      "GitHub Releases",
    ]);
    expect(c.plannedSources.map((s) => s.name)).toEqual(["Tukui"]);
    expect(c.importers.map((i) => i.name)).toEqual(["WowUp", "WowUp-CF", "instawow"]);
    expect(c.features.filter((f) => f.status === "available").map((f) => f.symbol)).toEqual([
      "Ad",
      "Up",
    ]);
  });

  it("adds Tukui as a source with the next release", () => {
    const tukui = (v: string) => catalogFor(v).sources.find((s) => s.name === "Tukui")!.status;
    expect(tukui("0.1.2")).toBe("planned");
    expect(tukui("0.1.3")).toBe("available");
  });

  it("adds rollback with the next release", () => {
    const rollback = (v: string) => catalogFor(v).features.find((f) => f.symbol === "Rb")!.status;
    expect(rollback("0.1.2")).toBe("planned");
    expect(rollback("0.1.3")).toBe("available");
  });

  it("adds the CurseForge app and Wago App importers with the next release", () => {
    const names = catalogFor("0.1.3").importers.map((i) => i.prose);
    expect(names).toContain("the CurseForge app");
    expect(names).toContain("the Wago App");
  });

  it("splits every source into available or planned", () => {
    const c = catalogFor("0.1.2");
    expect(c.availableSources.length + c.plannedSources.length).toBe(SOURCES.length);
  });
});

describe("catalog data", () => {
  it("has unique names", () => {
    const names = [...SOURCES.map((s) => s.name), ...IMPORTERS.map((i) => i.name)];
    expect(new Set(names).size).toBe(names.length);
    expect(new Set(FEATURES.map((f) => f.symbol)).size).toBe(FEATURES.length);
  });

  it("draws each source as a different real element", () => {
    for (const s of SOURCES) expect(ELEMENTS[s.number - 1], s.name).toBe(s.symbol);
    const numbers = SOURCES.map((s) => s.number);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it("uses plain versions for since", () => {
    for (const item of [...SOURCES, ...IMPORTERS, ...FEATURES]) {
      if (item.since !== undefined) expect(item.since).toMatch(/^\d+\.\d+\.\d+$/);
    }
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
