// The platforms Addonium ships for, and how to find each one's files in a release.
// This one table drives both the updater manifest and the download page.
//
// Release assets are named by the main repo's release scripts. macOS is live:
//   Addonium_<version>_aarch64.dmg, Addonium_<version>_aarch64.app.tar.gz(.sig)
// Windows and Linux follow Tauri 2's default bundle names with createUpdaterArtifacts
// (assumption recorded in #19). When those ports land, check these patterns against
// the real asset names. A .sig that no pattern here recognises fails the build (see
// manifest.ts), so a mismatch is caught rather than silently dropping a platform.

export type OS = "macos" | "windows" | "linux";

export interface InstallerKind {
  /** Matches the asset name. */
  pattern: RegExp;
  /** Short description for the download page, e.g. "Disk image". */
  label: string;
}

export interface Platform {
  /** Tauri updater platform key. Installed copies look themselves up by this; never rename. */
  key: string;
  os: OS;
  /** Human name, e.g. "macOS". */
  name: string;
  /** Hardware qualifier, e.g. "Apple Silicon". */
  arch: string;
  /** The updater bundle. Its signature is the asset with ".sig" appended. */
  updater: RegExp;
  /** Downloads for new installs, most recommended first. */
  installers: InstallerKind[];
}

export const PLATFORMS: readonly Platform[] = [
  {
    key: "darwin-aarch64",
    os: "macos",
    name: "macOS",
    arch: "Apple Silicon",
    updater: /_aarch64\.app\.tar\.gz$/,
    installers: [{ pattern: /_aarch64\.dmg$/, label: "Disk image" }],
  },
  {
    key: "windows-x86_64",
    os: "windows",
    name: "Windows",
    arch: "64-bit",
    updater: /_x64-setup\.exe$/,
    installers: [
      { pattern: /_x64-setup\.exe$/, label: "Installer" },
      { pattern: /_x64_[A-Za-z-]+\.msi$/, label: "MSI package" },
    ],
  },
  {
    key: "linux-x86_64",
    os: "linux",
    name: "Linux",
    arch: "x86-64",
    updater: /_amd64\.AppImage$/,
    installers: [
      { pattern: /_amd64\.AppImage$/, label: "AppImage" },
      { pattern: /_amd64\.deb$/, label: "Debian / Ubuntu package" },
      { pattern: /\.x86_64\.rpm$/, label: "Fedora / RPM package" },
    ],
  },
];

/** True if some platform claims this asset name as an updater bundle or an installer. */
export function isKnownAsset(name: string): boolean {
  return PLATFORMS.some(
    (p) => p.updater.test(name) || p.installers.some((i) => i.pattern.test(name)),
  );
}
