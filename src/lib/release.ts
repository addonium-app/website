// Build-time access to the latest published release of the app.
//
// Errors (rate limits, outages) THROW on purpose: a failed build keeps the
// previous deployment live, so installed apps keep their last good manifest.
// Only a genuine "no release" (404) yields null.

import { PLATFORMS, type Platform } from "./platforms";

export const RELEASES_API =
  "https://api.github.com/repos/addonium-app/addonium/releases/latest";

export interface ReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
  /** "sha256:<hex>" when GitHub provides it. */
  digest?: string | null;
}

export interface GitHubRelease {
  tag_name: string;
  name: string | null;
  body: string | null;
  html_url: string;
  published_at: string | null;
  draft: boolean;
  prerelease: boolean;
  assets: ReleaseAsset[];
}

type Fetch = typeof fetch;

const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

/** "v1.2.3" -> "1.2.3"; null if the tag isn't a semantic version. */
export function parseVersion(tag: string): string | null {
  const v = tag.startsWith("v") ? tag.slice(1) : tag;
  return SEMVER.test(v) ? v : null;
}

export async function fetchLatestRelease(
  fetchImpl: Fetch = fetch,
  token: string | undefined = process.env.GITHUB_TOKEN,
): Promise<GitHubRelease | null> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "addonium-website-build",
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetchImpl(RELEASES_API, { headers });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub API returned ${res.status} for the latest release`);

  const release = (await res.json()) as GitHubRelease;
  // /releases/latest never returns drafts or prereleases, but don't rely on it.
  if (release.draft || release.prerelease) return null;
  return release;
}

let cached: Promise<GitHubRelease | null> | undefined;

/** One API call per build, shared by every page and endpoint. */
export function getLatestRelease(): Promise<GitHubRelease | null> {
  cached ??= fetchLatestRelease();
  return cached;
}

export interface DownloadFile {
  name: string;
  label: string;
  url: string;
  size: number;
  sha256: string | null;
}

export interface PlatformDownload {
  platform: Platform;
  /** The recommended installer, then any alternatives. Never empty. */
  files: DownloadFile[];
}

export interface DownloadInfo {
  version: string;
  publishedAt: string;
  releaseUrl: string;
  /** Platforms present in the release, in PLATFORMS order. Never empty. */
  platforms: PlatformDownload[];
}

export function downloadInfo(release: GitHubRelease | null): DownloadInfo | null {
  if (!release?.published_at) return null;
  const version = parseVersion(release.tag_name);
  if (!version) return null;

  const platforms: PlatformDownload[] = [];
  for (const platform of PLATFORMS) {
    const files: DownloadFile[] = [];
    for (const kind of platform.installers) {
      // Two assets of one kind is ambiguous: offer neither rather than guess.
      const matches = release.assets.filter((a) => kind.pattern.test(a.name));
      if (matches.length !== 1) continue;
      const [a] = matches;
      const sha256 = a.digest?.startsWith("sha256:") ? a.digest.slice("sha256:".length) : null;
      files.push({ name: a.name, label: kind.label, url: a.browser_download_url, size: a.size, sha256 });
    }
    if (files.length > 0) platforms.push({ platform, files });
  }
  if (platforms.length === 0) return null;

  return { version, publishedAt: release.published_at, releaseUrl: release.html_url, platforms };
}
