import { describe, expect, it } from "vitest";
import { OTHER_MANAGERS, footprintBars, megabytes } from "./footprint";

describe("footprintBars", () => {
  const bars = footprintBars(6_054_705);

  it("puts the largest first and scales to it", () => {
    expect(bars[0]!.name).toBe("CurseForge app");
    expect(bars[0]!.percent).toBe(100);
    for (let i = 1; i < bars.length; i++) {
      expect(bars[i]!.bytes).toBeLessThanOrEqual(bars[i - 1]!.bytes);
    }
  });

  it("includes Addonium once, marked as ours", () => {
    const ours = bars.filter((b) => b.ours);
    expect(ours).toHaveLength(1);
    expect(ours[0]!.name).toBe("Addonium");
    expect(ours[0]!.percent).toBeCloseTo((6_054_705 / 283_185_427) * 100);
  });

  it("still scales when Addonium is the largest", () => {
    expect(footprintBars(500_000_000)[0]).toMatchObject({ name: "Addonium", percent: 100 });
  });
});

describe("measurements", () => {
  it("carry a version and a plausible size", () => {
    for (const m of OTHER_MANAGERS) {
      expect(m.version).toMatch(/^\d+\.\d+/);
      expect(m.bytes).toBeGreaterThan(1_000_000);
    }
  });
});

describe("megabytes", () => {
  it("uses decimal megabytes with one decimal", () => {
    expect(megabytes(6_054_705)).toBe("6.1 MB");
    expect(megabytes(283_185_427)).toBe("283.2 MB");
  });
});
