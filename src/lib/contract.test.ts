// Promises this site makes to the app in addonium-app/addonium. Installed copies and the
// app's release workflow depend on them, so they must not change by accident.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import type { UpdaterManifest } from "./manifest";
import { PLATFORMS } from "./platforms";

const root = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

const manifest: UpdaterManifest = {
  version: "0.1.0",
  notes: "",
  pub_date: "2026-12-20T10:00:00Z",
  platforms: { "darwin-aarch64": { signature: "sig", url: "https://example.invalid/a" } },
};
const getManifest = vi.fn<() => Promise<UpdaterManifest | null>>();
vi.mock("./manifest", () => ({ getManifest }));

describe("updater manifest URL", () => {
  // https://addonium.app/updates/latest.json is compiled into every installed copy.
  it("is served at /updates/latest.json", async () => {
    expect(existsSync(root("src/pages/updates/[name].json.ts"))).toBe(true);
    const { getStaticPaths } = await import("../pages/updates/[name].json");
    getManifest.mockResolvedValueOnce(manifest);
    expect(await getStaticPaths()).toEqual([
      { params: { name: "latest" }, props: { manifest } },
    ]);
  });

  it("is absent (404) when there is no valid manifest", async () => {
    const { getStaticPaths } = await import("../pages/updates/[name].json");
    getManifest.mockResolvedValueOnce(null);
    expect(await getStaticPaths()).toEqual([]);
  });
});

describe("platform keys", () => {
  // Installed copies look themselves up by key; renaming one strands that platform.
  it("keep their published names", () => {
    expect(PLATFORMS.map((p) => p.key)).toEqual(
      expect.arrayContaining(["darwin-aarch64", "windows-x86_64", "linux-x86_64"]),
    );
  });
});

describe("deploy workflow", () => {
  const deploy = readFileSync(root(".github/workflows/deploy.yml"), "utf8");
  const triggers = deploy.slice(deploy.indexOf("\non:"), deploy.indexOf("\npermissions:"));

  // The app's release workflow runs `gh workflow run deploy.yml -R addonium-app/website`.
  it("keeps its file name and workflow_dispatch trigger", () => {
    expect(triggers).toMatch(/^ {2}workflow_dispatch:/m);
  });
});
