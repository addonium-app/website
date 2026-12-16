# addonium.app

The website for [Addonium](https://github.com/addonium-app/addonium), a World of Warcraft addon
manager and launcher for macOS. It's a static [Astro](https://astro.build) site deployed to GitHub
Pages at **[addonium.app](https://addonium.app)**.

It serves:

- the landing and download pages,
- the privacy policy and terms,
- `/.well-known/security.txt`,
- **`/updates/latest.json`**, the updater manifest polled by installed copies of the app (see
  [ADR-0008](https://github.com/addonium-app/addonium/blob/main/docs/developers/adr/0008-updater-endpoint-own-domain.md)).

The download page and the manifest are generated at build time from the latest published release of
`addonium-app/addonium`. The site rebuilds when a release is published, daily, and on demand.

Documentation for the app lives at [docs.addonium.app](https://docs.addonium.app).

## Develop

```sh
npm ci
npm run dev      # http://localhost:4321
npm run check    # type and template checks
npm test         # unit tests
npm run build    # static output in dist/
```

Requires Node 26 (see `.nvmrc`). Set `GITHUB_TOKEN` to avoid GitHub API rate limits during local
builds; it's optional.

## Brand assets

`public/brand/`, `public/fonts/`, `public/favicon.svg`, `public/favicon-32.png` and
`public/apple-touch-icon.png` are copied from
[`assets/brand/`](https://github.com/addonium-app/addonium/tree/main/assets/brand) in the main
repo, where they are generated (last synced from main repo commit `828eec9`). Don't edit them
here; regenerate them there and copy them over. Space Grotesk is under the SIL Open Font
License (`public/fonts/OFL.txt`).

`public/screenshots/` holds app screenshots, resized with `sips -Z <width>` from full-size
macOS window captures (transparent background, window shadow kept).

`public/og.png`, the link-preview image, is rendered from `scripts/og.html` with
`npm run og` (needs Google Chrome).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Issues about the app itself belong in the
[main repository](https://github.com/addonium-app/addonium/issues).

## Licence

[Apache License 2.0](LICENSE). Addonium is not affiliated with or endorsed by Blizzard
Entertainment. World of Warcraft and Battle.net are trademarks or registered trademarks of Blizzard
Entertainment, Inc.
