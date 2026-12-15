import { describe, expect, it, vi } from "vitest";
import { downloadInfo, fetchLatestRelease, parseVersion, type GitHubRelease } from "./release";
import { buildManifest, isTauriSignature, PLATFORM } from "./manifest";
import { securityTxt } from "./security-txt";

// Synthetic fixtures only; tests never call the live GitHub API.
const SIG = Buffer.from(
  "untrusted comment: signature from tauri secret key\nRUQ0ZXN0c2lnbmF0dXJl\ntrusted comment: timestamp:1765800000\tfile:Addonium.app.tar.gz\nZmFrZQ==\n",
).toString("base64");

const asset = (name: string, extra: Partial<{ size: number; digest: string }> = {}) => ({
  name,
  browser_download_url: `https://github.com/addonium-app/addonium/releases/download/v0.1.0/${name}`,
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
    asset("Addonium_aarch64.app.tar.gz"),
    asset("Addonium_aarch64.app.tar.gz.sig"),
  ],
  ...over,
});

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
    expect(d?.dmg.name).toBe("Addonium_0.1.0_aarch64.dmg");
    expect(d?.dmg.sha256).toBe("abc123");
  });
  it("is null without a release or a dmg", () => {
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
        [PLATFORM]: {
          signature: SIG,
          url: "https://github.com/addonium-app/addonium/releases/download/v0.1.0/Addonium_aarch64.app.tar.gz",
        },
      },
    });
    expect(getText).toHaveBeenCalledWith(
      "https://github.com/addonium-app/addonium/releases/download/v0.1.0/Addonium_aarch64.app.tar.gz.sig",
    );
  });

  it("is absent when there is no release", async () => {
    expect(await buildManifest(null, sigFetcher())).toBeNull();
  });

  it("is absent when the .sig asset is missing", async () => {
    const r = release({ assets: [asset("Addonium_aarch64.app.tar.gz")] });
    expect(await buildManifest(r, sigFetcher())).toBeNull();
  });

  it("is absent when the bundle is missing", async () => {
    const r = release({ assets: [asset("Addonium_0.1.0_aarch64.dmg")] });
    expect(await buildManifest(r, sigFetcher())).toBeNull();
  });

  it("is absent for a non-semver tag", async () => {
    expect(await buildManifest(release({ tag_name: "nightly" }), sigFetcher())).toBeNull();
  });

  it("is absent when the signature is malformed", async () => {
    expect(await buildManifest(release(), sigFetcher("<html>not a signature</html>"))).toBeNull();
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
