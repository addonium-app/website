# CLAUDE.md — working rules for this repository

This file is the contract between the maintainer and Claude Code. Read it at the start of every session.
This repo is the **website** for Addonium. The app, its product spec and its ADRs live in
[`addonium-app/addonium`](https://github.com/addonium-app/addonium). Decisions that affect the
website, such as [ADR-0008](https://github.com/addonium-app/addonium/blob/main/docs/developers/adr/0008-updater-endpoint-own-domain.md)
(updater endpoint), are made there. Don't relitigate them here.

## Project in one paragraph

A static site at **https://addonium.app**, built with Astro and deployed to GitHub Pages by GitHub
Actions. It has a landing page, a download page, a privacy policy, terms, and
`/.well-known/security.txt`. It also links to the docs site (docs.addonium.app) and the main repo.
At build time it reads the latest published release of `addonium-app/addonium` from the GitHub
API. That one source feeds both the download page and the **updater manifest at
`/updates/latest.json`**, which every installed copy of the app polls.

## Stack

- **Site:** Astro (static output), TypeScript strict
- **Tests:** Vitest for build-time logic (release data, manifest generation)
- **Hosting:** GitHub Pages via Actions, custom domain `addonium.app`
- **VCS / tracking:** GitHub, public repo `addonium-app/website`, driven with the `gh` CLI

## Layout

```
/src/pages      routes (index, download, privacy, terms, updates/, .well-known/)
/src/layouts    shared page layout
/src/lib        build-time logic (GitHub release data, manifest) with unit tests
/public         static files copied as-is (CNAME, favicon)
```

## Hard rules (non-negotiable)

1. **No tracking.** No analytics, cookies, fingerprinting, or third-party requests from pages: no external fonts, scripts, embeds or images. Everything is served from addonium.app.
2. **No client-side JavaScript unless a page genuinely needs it.** Pages are static HTML and CSS.
3. **The updater manifest must be correct or absent.** Never emit a partial or guessed `latest.json`. If the release lacks a valid version, bundle or signature, emit nothing (404). Installed apps depend on this file.
4. **Secrets never enter the repo or logs.** The build only uses the workflow's own `GITHUB_TOKEN` (read-only).
5. **Legal pages change only with the maintainer's approval.** The privacy policy must describe what the app and the site actually do. If behaviour changes in the main repo, update the policy in the same cycle.
6. **Atomic, reproducible builds:** every deploy is a full rebuild from `main`; no hand-edited artifacts.

## Git and commit rules

- **Never add AI attribution to commits, pull requests, issues, or comments.** No `Co-Authored-By` trailers, no "Generated with Claude Code" footers, no session links. This is also enforced in `.claude/settings.json`; do not override it.
- Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`, `ci:`), imperative mood, ≤72-char subject.
- Reference the GitHub issue in the body: `Refs #12` while in progress, `Closes #12` on the commit/PR that finishes it.
- One logical change per commit.
- Work on feature branches (`<issue-number>-short-slug`), merge via PR. Never push directly to `main`.
- PRs are **squash-merged** (the only merge method). The squash commit uses the PR title and body, so the PR title must be a Conventional Commit subject and the body must carry `Closes #N`.
- The `main-protection` ruleset blocks direct pushes, force pushes and deletion of `main`, and requires linear history and signed commits. Never force-push.

## GitHub workflow (via `gh`)

- **The repo is public.** No secrets, private hostnames or personal data in issues, PRs, commits or comments.
- **Milestones:** `M0: Launch`, then `Backlog`. Manage them with `gh api repos/addonium-app/website/milestones`.
- **Issues:** before starting work, find or create its issue (`gh issue create --milestone … --label …`) with a short description, acceptance criteria as a checklist, milestone and labels.
- **Labels (scoped, one colour per scope):** `type:feature|bug|chore|docs|spike`, `area:content|design|download|security|ci`, `prio:high|medium|low`. Don't add labels outside these scopes without asking.
- Keep issues current, close them via PR, and file discovered work as new issues. At the end of each session, post a short progress comment on every issue you touched.

## Testing

- `npm run check` (astro check), `npm test` (Vitest) and `npm run build` must pass before a PR is ready.
- Build-time logic is tested with **synthetic** release fixtures. Never call the live GitHub API from tests.

## Working style

- Prefer small, reviewable PRs.
- When the main repo's spec is ambiguous about the site, ask, or record the assumption in the issue.
