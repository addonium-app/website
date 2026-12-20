// Download sizes for the homepage's footprint chart: macOS disk images for Apple Silicon.
//
// Addonium's size comes from the latest release at build time. The others are measurements
// of each app's official disk image, so they carry the version and the date measured.
// Re-measure them now and then, and keep the claims to what the numbers show.

export const MEASURED_ON = "21 December 2026";

export interface Measured {
  name: string;
  version: string;
  bytes: number;
}

export const OTHER_MANAGERS: readonly Measured[] = [
  { name: "CurseForge app", version: "1.341.0", bytes: 283_185_427 },
  { name: "WowUp-CF", version: "2.25.5", bytes: 127_720_485 },
  { name: "Wago App", version: "3.0.2", bytes: 124_994_704 },
  { name: "instawow", version: "7.3.1", bytes: 38_569_845 },
];

export interface Bar {
  name: string;
  bytes: number;
  /** Share of the largest bar, 0 to 100. */
  percent: number;
  ours: boolean;
}

/** The chart's rows, largest first, with Addonium's disk image among them. */
export function footprintBars(addoniumBytes: number): Bar[] {
  const rows = [
    ...OTHER_MANAGERS.map((m) => ({ name: m.name, bytes: m.bytes, ours: false })),
    { name: "Addonium", bytes: addoniumBytes, ours: true },
  ].sort((a, b) => b.bytes - a.bytes);
  const max = rows[0]!.bytes;
  return rows.map((r) => ({ ...r, percent: (r.bytes / max) * 100 }));
}

/** Decimal megabytes, as Finder and the download page show them: "6.1 MB". */
export function megabytes(bytes: number): string {
  return `${(bytes / 1_000_000).toFixed(1)} MB`;
}
