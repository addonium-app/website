// What the app can do, as one list for every page that mentions it: the homepage, the download
// page and the meta description. Keep it aligned with the main repo: its README's Status section
// and the player guide (docs/users/sources.md and docs/users/switching-managers.md).
//
// Each item says which release it first ships in (`since`). The pages compare that with the
// latest published release, so an item listed ahead of its release turns on by itself when the
// release's deploy runs. An item without `since` isn't in any release yet: a source or feature
// is shown as planned, an importer isn't shown at all.
//

// Each source is drawn as a real element whose symbol hints at its name. The Addonium mark is
// element 119, just past the end of the real table.

/** The release after 0.1.2, whatever its number: anything later than 0.1.2 counts. */
const NEXT = "0.1.3";

export type Status = "available" | "planned";

interface Shipping {
  /** The first release that includes it; absent while it's in no release. */
  since?: string;
}

export interface Source extends Shipping {
  /** A real element: its atomic number and symbol. */
  number: number;
  symbol: string;
  name: string;
  /** For tight spots such as the hero's tiles; defaults to name. */
  short?: string;
  /** What a player needs to use it, in a few words. */
  needs: string;
  /** What it offers, when the name doesn't say. */
  note?: string;
}

export const SOURCES: readonly Source[] = [
  // Californium: the abbreviation already fits.
  {
    number: 98,
    symbol: "Cf",
    name: "CurseForge",
    needs: "Your own API key (free)",
    since: "0.1.2",
  },
  // Tungsten: W for Wago.
  {
    number: 74,
    symbol: "W",
    name: "Wago Addons",
    needs: "A key from an eligible Wago Patreon tier",
    since: "0.1.2",
  },
  // Iodine: I for Interface.
  { number: 53, symbol: "I", name: "WoWInterface", needs: "No key needed", since: "0.1.2" },
  // Hydrogen: H for Hub.
  {
    number: 1,
    symbol: "H",
    name: "GitHub Releases",
    short: "GitHub",
    needs: "No key needed (a free token is optional)",
    since: "0.1.2",
  },
  // Titanium: the first and last letters of Tukui. Tukui staff gave permission to use their API on
  // 2026-12-21 (addonium-app/addonium#143); release builds offer it from #191.
  {
    number: 22,
    symbol: "Ti",
    name: "Tukui",
    needs: "No key needed",
    note: "Official ElvUI and Tukui releases",
    since: NEXT,
  },
];

export interface Importer extends Shipping {
  name: string;
  /** The name in running text, when it differs: "the CurseForge app". */
  prose?: string;
}

/** Addon managers whose records Addonium can read when you switch. */
export const IMPORTERS: readonly Importer[] = [
  { name: "WowUp", since: "0.1.2" },
  { name: "WowUp-CF", since: "0.1.2" },
  { name: "instawow", since: "0.1.2" },
  // On main since addonium-app/addonium#173 (after 0.1.2).
  { name: "CurseForge app", prose: "the CurseForge app", since: NEXT },
  { name: "Wago App", prose: "the Wago App", since: NEXT },
];

export interface Feature extends Shipping {
  /** An invented two-letter symbol: features aren't elements. */
  symbol: string;
  title: string;
  text: string;
}

/** Rollback, on main since addonium-app/addonium#176 (after 0.1.2). */
export const ROLLBACK: Feature = {
  symbol: "Rb",
  title: "One-click rollback",
  text: "Go back to the release you had before, downloaded again from the addon's source.",
  since: NEXT,
};

export const FEATURES: readonly Feature[] = [
  {
    symbol: "Ad",
    title: "Recognises what you have",
    text: "Finds every game version and its addons, matches each addon to its project by file fingerprints, and asks before managing it.",
    since: "0.1.2",
  },
  {
    symbol: "Up",
    title: "Safe updates",
    text: "Update one addon or a whole game version. Downloads are checked, folders are swapped atomically, and your WTF settings are backed up first.",
    since: "0.1.2",
  },
  ROLLBACK,
  {
    symbol: "La",
    title: "A launcher that cooperates",
    text: "Launches each game version through Battle.net, shows patch status, and helps when the Blizzard Agent stops responding.",
  },
  {
    symbol: "Nw",
    title: "News for your versions",
    text: "Properly attributed news from WoW sources, filtered to the game versions you actually play.",
  },
  {
    symbol: "Mv",
    title: "Moves with you",
    text: "Export a snapshot to a folder you choose, then import it on your next machine.",
  },
];

/**
 * Game versions Addonium finds and manages, named as the app names them (the main repo's
 * crates/launcher/src/products.rs). Their PTRs and betas are covered too, and a product the
 * app doesn't know yet still appears in it, named after its folder.
 */
export const GAME_VERSIONS: readonly string[] = [
  "Retail",
  "Classic",
  "Classic Era",
  "Anniversary",
  "Forever",
];
export const TEST_CLIENTS = "PTRs and betas";

export const DOCS = {
  sources: "https://docs.addonium.app/users/sources/",
  switching: "https://docs.addonium.app/users/switching-managers/",
  updating: "https://docs.addonium.app/users/updating/",
} as const;

/** "A, B and C", or "A, B or C" */
export function listOf(names: readonly string[], conjunction: "and" | "or" = "and"): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} ${conjunction} ${names.at(-1)}`;
}

/** Compares the numeric parts of two versions ("0.1.10" > "0.1.9"); suffixes are ignored. */
export function compareVersions(a: string, b: string): number {
  const parts = (v: string) => v.split(/[-+]/)[0]!.split(".").map((n) => Number(n) || 0);
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/**
 * Whether an item is in the given release. With no release published, everything that has
 * a release planned (`since`) counts, so a pre-release site describes the coming build.
 */
export function ships(item: Shipping, version: string | null): boolean {
  if (item.since === undefined) return false;
  return version === null || compareVersions(version, item.since) >= 0;
}

/** Everything above, as of one release (the latest published one, or null for none). */
export function catalogFor(version: string | null) {
  const status = (item: Shipping): Status => (ships(item, version) ? "available" : "planned");
  const sources = SOURCES.map((s) => ({ ...s, status: status(s) }));
  return {
    sources,
    availableSources: sources.filter((s) => s.status === "available"),
    plannedSources: sources.filter((s) => s.status === "planned"),
    importers: IMPORTERS.filter((i) => ships(i, version)).map((i) => ({
      name: i.name,
      prose: i.prose ?? i.name,
    })),
    features: FEATURES.map((f) => ({ ...f, status: status(f) })),
  };
}
