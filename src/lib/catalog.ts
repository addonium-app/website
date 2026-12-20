// What the app can do today, as one list for every page that mentions it: the homepage, the
// download page and the meta description. Keep it aligned with the player guide in the main
// repo (docs/users/sources.md and docs/users/switching-from-wowup.md).
//
// A provider still in development is listed as "planned". An importer is listed only once it
// ships. Tukui (addonium-app/addonium#143) joins SOURCES when its client lands, as titanium
// (22, Ti: the first and last letters of Tukui), with the note that it provides the official
// ElvUI and Tukui releases.
//
// Each source is drawn as a real element whose symbol hints at its name. The Addonium mark is
// element 119, just past the end of the real table.

export type Status = "available" | "planned";

export interface Source {
  /** A real element: its atomic number and symbol. */
  number: number;
  symbol: string;
  name: string;
  /** For tight spots such as the hero's tiles; defaults to name. */
  short?: string;
  status: Status;
  /** What a player needs to use it, in a few words. */
  needs: string;
}

export const SOURCES: readonly Source[] = [
  // Californium: the abbreviation already fits.
  {
    number: 98,
    symbol: "Cf",
    name: "CurseForge",
    status: "available",
    needs: "Your own API key (free)",
  },
  // Tungsten: W for Wago.
  {
    number: 74,
    symbol: "W",
    name: "Wago Addons",
    status: "available",
    needs: "A key from an eligible Wago Patreon tier",
  },
  // Iodine: I for Interface.
  { number: 53, symbol: "I", name: "WoWInterface", status: "available", needs: "No key needed" },
  // Hydrogen: H for Hub.
  {
    number: 1,
    symbol: "H",
    name: "GitHub Releases",
    short: "GitHub",
    status: "planned",
    needs: "Planned",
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

export interface Importer {
  name: string;
}

/** Addon managers whose records Addonium can read when you switch. */
export const IMPORTERS: readonly Importer[] = [{ name: "WowUp" }, { name: "WowUp-CF" }];

export const DOCS = {
  sources: "https://docs.addonium.app/users/sources/",
  switching: "https://docs.addonium.app/users/switching-from-wowup/",
} as const;

/** "A, B and C", or "A, B or C" */
export function listOf(names: readonly string[], conjunction: "and" | "or" = "and"): string {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} ${conjunction} ${names.at(-1)}`;
}

export const availableSources = SOURCES.filter((s) => s.status === "available");
export const plannedSources = SOURCES.filter((s) => s.status === "planned");
