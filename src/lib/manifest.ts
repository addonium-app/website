// Tauri updater manifest served at https://addonium.app/updates/latest.json
// (main repo ADR-0008). Rule: correct or absent.
//
// - Structural problems with the release (bad version, no recognised bundle, a
//   bundle without its .sig, a malformed signature, two bundles for one platform)
//   return null, so no file is emitted.
// - A platform with no bundle in the release is left out; the app treats a missing
//   platform as "no update".
// - Errors THROW, so the build fails and the previous deployment stays live:
//   transient fetch errors, and a .sig asset that no platform in platforms.ts
//   recognises. The latter means the main repo renamed or added a bundle, and
//   silently dropping that platform would cut its users off from updates.

import { isKnownAsset, PLATFORMS } from "./platforms";
import { getLatestRelease, parseVersion, type GitHubRelease } from "./release";

export interface UpdaterManifest {
  version: string;
  notes: string;
  pub_date: string;
  platforms: Record<string, { signature: string; url: string }>;
}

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

  for (const sig of release.assets.filter((a) => a.name.endsWith(".sig"))) {
    if (!isKnownAsset(sig.name.slice(0, -".sig".length))) {
      throw new Error(
        `Release ${release.tag_name} has an updater signature no platform recognises: ` +
          `${sig.name}. Add or fix its platform in src/lib/platforms.ts.`,
      );
    }
  }

  const platforms: UpdaterManifest["platforms"] = {};
  for (const platform of PLATFORMS) {
    const bundles = release.assets.filter((a) => platform.updater.test(a.name));
    if (bundles.length === 0) continue;
    if (bundles.length > 1) return null;
    const [bundle] = bundles;

    const sigAsset = release.assets.find((a) => a.name === `${bundle.name}.sig`);
    if (!sigAsset) return null;

    const signature = (await getText(sigAsset.browser_download_url)).trim();
    if (!isTauriSignature(signature)) return null;

    platforms[platform.key] = { signature, url: bundle.browser_download_url };
  }
  if (Object.keys(platforms).length === 0) return null;

  return {
    version,
    notes: (release.body ?? "").trim(),
    pub_date: release.published_at,
    platforms,
  };
}

let cached: Promise<UpdaterManifest | null> | undefined;

export function getManifest(): Promise<UpdaterManifest | null> {
  cached ??= getLatestRelease().then((r) => buildManifest(r));
  return cached;
}
