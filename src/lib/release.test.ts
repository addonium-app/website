import { describe, expect, it, vi } from "vitest";
import { downloadInfo, fetchLatestRelease, parseVersion, type GitHubRelease } from "./release";
import { buildManifest, isTauriSignature } from "./manifest";
import { securityTxt } from "./security-txt";

// Synthetic fixtures only; tests never call the live GitHub API.
const SIG = Buffer.from(
  "untrusted comment: signature from tauri secret key\nRUQ0ZXN0c2lnbmF0dXJl\ntrusted comment: timestamp:1765800000\tfile:Addonium.app.tar.gz\nZmFrZQ==\n",
).toString("base64");

const DL = "https://github.com/addonium-app/addonium/releases/download/v0.1.0";

const asset = (name: string, extra: Partial<{ size: number; digest: string }> = {}) => ({
  name,
  browser_download_url: `${DL}/${name}`,
  size: extra.size ?? 1234,
  digest: extra.digest ?? null,
});

const release = (over: Partial<GitHubRelease> = {}): GitHubRelease => ({
  tag_name: "v0.1.0",
  name: "Addonium 0.1.0",
  body: "  First release.  ",
  html_url: "https://github.com/addonium-app/addonium/releases/tag/v0.1.0",
  published_at: "2026-12-20T10:00:00Z",
  draft: false,
  prerelease: false,
  assets: [
    asset("Addonium_0.1.0_aarch64.dmg", { size: 15_000_000, digest: "sha256:abc123" }),
    asset("Addonium_0.1.0_aarch64.app.tar.gz"),
    asset("Addonium_0.1.0_aarch64.app.tar.gz.sig"),
  ],
  ...over,
});

// The asset names the main repo's release scripts produce (macOS), and Tauri 2's
// defaults for the Windows and Linux ports (assumed until they land, see #19).
const MAC = ["Addonium_0.1.0_aarch64.dmg", "Addonium_0.1.0_aarch64.app.tar.gz", "Addonium_0.1.0_aarch64.app.tar.gz.sig"];
const WINDOWS = [
  "Addonium_0.1.0_x64-setup.exe",
  "Addonium_0.1.0_x64-setup.exe.sig",
  "Addonium_0.1.0_x64_en-US.msi",
  "Addonium_0.1.0_x64_en-US.msi.sig",
];
const LINUX = [
  "Addonium_0.1.0_amd64.AppImage",
  "Addonium_0.1.0_amd64.AppImage.sig",
  "Addonium_0.1.0_amd64.deb",
  "Addonium-0.1.0-1.x86_64.rpm",
];
const withAssets = (...names: string[]) => release({ assets: names.map((n) => asset(n)) });
const without = (names: string[], drop: string) => names.filter((n) => n !== drop);

const sigFetcher = (text = SIG) => vi.fn(async () => text);

describe("parseVersion", () => {
  it("strips a leading v and accepts semver", () => {
    expect(parseVersion("v1.2.3")).toBe("1.2.3");
    expect(parseVersion("1.2.3-beta.1")).toBe("1.2.3-beta.1");
  });
  it("rejects non-semver tags", () => {
    expect(parseVersion("latest")).toBeNull();
    expect(parseVersion("v1.2")).toBeNull();
  });
});

describe("fetchLatestRelease", () => {
  it("returns null when there is no release (404)", async () => {
    const f = vi.fn(async () => new Response("", { status: 404 }));
    expect(await fetchLatestRelease(f as unknown as typeof fetch, undefined)).toBeNull();
  });
  it("throws on other errors so the previous deployment stays live", async () => {
    const f = vi.fn(async () => new Response("", { status: 503 }));
    await expect(fetchLatestRelease(f as unknown as typeof fetch, undefined)).rejects.toThrow();
  });
  it("sends the token when given", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify(release()), { status: 200 }));
    await fetchLatestRelease(f as unknown as typeof fetch, "t0ken");
    const init = f.mock.calls[0] as unknown as [string, RequestInit];
    expect((init[1].headers as Record<string, string>).Authorization).toBe("Bearer t0ken");
  });
});

describe("downloadInfo", () => {
  it("extracts version, dmg and sha256", () => {
    const d = downloadInfo(release());
    expect(d?.version).toBe("0.1.0");
    expect(d?.platforms.map((p) => p.platform.key)).toEqual(["darwin-aarch64"]);
    expect(d?.platforms[0]?.files).toEqual([
      {
        name: "Addonium_0.1.0_aarch64.dmg",
        label: "Disk image",
        url: `${DL}/Addonium_0.1.0_aarch64.dmg`,
        size: 15_000_000,
        sha256: "abc123",
      },
    ]);
  });
  it("lists every platform in the release, recommended installer first", () => {
    const d = downloadInfo(withAssets(...LINUX, ...MAC, ...WINDOWS));
    expect(d?.platforms.map((p) => [p.platform.key, p.files.map((f) => f.name)])).toEqual([
      ["darwin-aarch64", ["Addonium_0.1.0_aarch64.dmg"]],
      ["windows-x86_64", ["Addonium_0.1.0_x64-setup.exe", "Addonium_0.1.0_x64_en-US.msi"]],
      [
        "linux-x86_64",
        ["Addonium_0.1.0_amd64.AppImage", "Addonium_0.1.0_amd64.deb", "Addonium-0.1.0-1.x86_64.rpm"],
      ],
    ]);
  });
  it("never offers an Intel Mac dmg as the Apple Silicon download", () => {
    expect(downloadInfo(withAssets("Addonium_0.1.0_x64.dmg"))).toBeNull();
  });
  it("is null without a release or an installer", () => {
    expect(downloadInfo(null)).toBeNull();
    expect(downloadInfo(release({ assets: [] }))).toBeNull();
  });
});

describe("buildManifest", () => {
  it("builds a complete Tauri manifest", async () => {
    const getText = sigFetcher();
    const m = await buildManifest(release(), getText);
    expect(m).toEqual({
      version: "0.1.0",
      notes: "First release.",
      pub_date: "2026-12-20T10:00:00Z",
      platforms: {
        "darwin-aarch64": { signature: SIG, url: `${DL}/Addonium_0.1.0_aarch64.app.tar.gz` },
      },
    });
    expect(getText).toHaveBeenCalledWith(`${DL}/Addonium_0.1.0_aarch64.app.tar.gz.sig`);
  });

  it("lists every platform in the release", async () => {
    const m = await buildManifest(withAssets(...MAC, ...WINDOWS, ...LINUX), sigFetcher());
    expect(m?.platforms).toEqual({
      "darwin-aarch64": { signature: SIG, url: `${DL}/Addonium_0.1.0_aarch64.app.tar.gz` },
      "windows-x86_64": { signature: SIG, url: `${DL}/Addonium_0.1.0_x64-setup.exe` },
      "linux-x86_64": { signature: SIG, url: `${DL}/Addonium_0.1.0_amd64.AppImage` },
    });
  });

  it("leaves out a platform the release doesn't include", async () => {
    const m = await buildManifest(withAssets(...MAC, ...LINUX), sigFetcher());
    expect(Object.keys(m?.platforms ?? {})).toEqual(["darwin-aarch64", "linux-x86_64"]);
  });

  it("is absent when there is no release", async () => {
    expect(await buildManifest(null, sigFetcher())).toBeNull();
  });

  it("is absent when any platform's .sig is missing", async () => {
    const r = withAssets(...MAC, ...without(WINDOWS, "Addonium_0.1.0_x64-setup.exe.sig"));
    expect(await buildManifest(r, sigFetcher())).toBeNull();
  });

  it("is absent when there is no updater bundle", async () => {
    expect(await buildManifest(withAssets("Addonium_0.1.0_aarch64.dmg"), sigFetcher())).toBeNull();
  });

  it("is absent when one platform has two bundles", async () => {
    const r = withAssets(...MAC, "Addonium_0.1.1_aarch64.app.tar.gz", "Addonium_0.1.1_aarch64.app.tar.gz.sig");
    expect(await buildManifest(r, sigFetcher())).toBeNull();
  });

  it("is absent for a non-semver tag", async () => {
    expect(await buildManifest(release({ tag_name: "nightly" }), sigFetcher())).toBeNull();
  });

  it("is absent when any signature is malformed", async () => {
    const getText = vi.fn(async (url: string) =>
      url.endsWith("_amd64.AppImage.sig") ? "<html>not a signature</html>" : SIG,
    );
    expect(await buildManifest(withAssets(...MAC, ...LINUX), getText)).toBeNull();
  });

  // A renamed or new bundle must not silently drop a platform from updates.
  it("fails the build on a signature no platform recognises", async () => {
    const r = withAssets(...MAC, "Addonium_0.1.0_arm64-setup.exe", "Addonium_0.1.0_arm64-setup.exe.sig");
    await expect(buildManifest(r, sigFetcher())).rejects.toThrow(
      "Addonium_0.1.0_arm64-setup.exe.sig",
    );
  });

  it("never publishes an Intel Mac bundle as darwin-aarch64", async () => {
    const r = withAssets("Addonium_0.1.0_x64.app.tar.gz", "Addonium_0.1.0_x64.app.tar.gz.sig");
    await expect(buildManifest(r, sigFetcher())).rejects.toThrow("x64.app.tar.gz.sig");
  });

  it("propagates fetch errors (build fails, old deployment stays)", async () => {
    const failing = vi.fn(async () => {
      throw new Error("network");
    });
    await expect(buildManifest(release(), failing)).rejects.toThrow("network");
  });
});

describe("isTauriSignature", () => {
  it("accepts a minisign-style base64 signature", () => expect(isTauriSignature(SIG)).toBe(true));
  it("rejects arbitrary text", () => expect(isTauriSignature("hello")).toBe(false));
});

describe("securityTxt", () => {
  it("expires one year after the build date at midnight UTC", () => {
    const txt = securityTxt(new Date("2026-12-15T13:45:00Z"));
    expect(txt).toContain("Expires: 2027-12-15T00:00:00Z\n");
    expect(txt).toContain("Contact: mailto:security@addonium.app\n");
    expect(txt.endsWith("\n")).toBe(true);
  });
});
