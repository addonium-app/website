# Contributing to addonium.app

Thanks for helping! This repository is only the website. Bugs and ideas about the app itself
belong in [addonium-app/addonium](https://github.com/addonium-app/addonium/issues).

- **Issues first.** Open or find an issue before larger changes. Typo fixes are welcome directly.
- **Branches and PRs.** Branch from `main` as `<issue-number>-short-slug` and open a PR that links
  the issue (`Closes #12`). PRs are squash-merged.
- **Commit messages.** Use [Conventional Commits](https://www.conventionalcommits.org/) in the imperative mood,
  with a subject of 72 characters or fewer. The PR title becomes the squash commit subject, so it must follow the same format.
- **Ground rules.** No analytics, cookies or third-party requests, and no client-side JavaScript
  unless a page needs it. `CLAUDE.md` lists all the rules.
- **Before marking a PR ready:** `npm run check`, `npm test` and `npm run build` must pass.

By contributing you agree that your contributions are licensed under the [Apache-2.0](LICENSE)
licence. Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
