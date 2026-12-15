// Tauri updater manifest served at https://addonium.app/updates/latest.json
// (main repo ADR-0008). Rule: correct or absent. Structural problems with the
// release (no bundle, no .sig, bad version, malformed signature) return null
// so no file is emitted; transient fetch errors throw so the build fails and
// the previous deployment stays live.

import { getLatestRelease, parseVersion, type GitHubRelease } from "./release";

export interface UpdaterManifest {
  version: string;
  notes: string;
  pub_date: string;
  platforms: Record<string, { signature: string; url: string }>;
}

/** Apple Silicon only (main repo #50). */
export const PLATFORM = "darwin-aarch64";

export type FetchText = (url: string) => Promise<string>;

export const fetchText: FetchText = async (url) => {
  const res = await fetch(url, { headers: { "User-Agent": "addonium-website-build" } });
  if (!res.ok) throw new Error(`Fetching ${url} returned ${res.status}`);
  return res.text();
};

/** A Tauri .sig file is base64 of a minisign signature with "untrusted comment:" lines. */
export function isTauriSignature(sig: string): boolean {
  if (!/^[A-Za-z0-9+/=\s]+$/.test(sig)) return false;
  try {
    const decoded = Buffer.from(sig, "base64").toString("utf8");
    // "\ntrusted comment:" must be matched at a line start: "untrusted comment:" contains it too.
    return decoded.startsWith("untrusted comment:") && decoded.includes("\ntrusted comment:");
  } catch {
    return false;
  }
}

export async function buildManifest(
  release: GitHubRelease | null,
  getText: FetchText = fetchText,
): Promise<UpdaterManifest | null> {
  if (!release?.published_at) return null;
  const version = parseVersion(release.tag_name);
  if (!version) return null;

  const bundles = release.assets.filter((a) => a.name.endsWith(".app.tar.gz"));
  const bundle =
    bundles.length === 1 ? bundles[0] : bundles.find((a) => a.name.includes("aarch64"));
  if (!bundle) return null;

  const sigAsset = release.assets.find((a) => a.name === `${bundle.name}.sig`);
  if (!sigAsset) return null;

  const signature = (await getText(sigAsset.browser_download_url)).trim();
  if (!isTauriSignature(signature)) return null;

  return {
    version,
    notes: (release.body ?? "").trim(),
    pub_date: release.published_at,
    platforms: { [PLATFORM]: { signature, url: bundle.browser_download_url } },
  };
}

let cached: Promise<UpdaterManifest | null> | undefined;

export function getManifest(): Promise<UpdaterManifest | null> {
  cached ??= getLatestRelease().then((r) => buildManifest(r));
  return cached;
}
