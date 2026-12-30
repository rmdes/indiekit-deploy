# Changelog

All notable changes to this project will be documented in this file.

## 2026-12-30 — Current Indiekit, and a stack that starts

New installs did not start: the images had Node 22, which current Indiekit packages no longer support, and the Caddyfile was not valid.

- **Indiekit 1.0.0-beta.32**, Node 24, and the current plugin registry and theme.
- **Every build is a full one** that goes online only when it succeeded, instead of `eleventy --watch --incremental`, which could leave a new post out for good.
- **The same plugins as before**, plus the event, jam and RSVP post types. The registry now turns most plugins on by default; `config/plugins.yaml` lists those this repository leaves off. Each is now set up for the theme, so `make plugin-add` is enough.
- `@rmdes/indiekit-startup-gate` is gone, as no plugin needs it.
- The theme's CV page works with the `cv` plugin: an empty CV no longer replaces its data.
- **`make test`** starts the whole stack and posts to it. Images are only published when it passes.

To update: `git pull && make init`, then `docker compose pull && docker compose up -d`. Your posts, database and settings stay.

## 2026-07-15 — Registry-driven plugin architecture

Replaces the hand-maintained `core`/`full` plugin profiles with a shared plugin **registry** + a per-deployment **`config/plugins.yaml`**. Plugin selection is now composed at build time instead of being split across duplicated package/config files. See **[MIGRATION.md](MIGRATION.md)** for the operator upgrade path.

### Plugin selection (BREAKING)

- **One image, no profiles.** The `PROFILE=core|full` build arg is gone; there is a single `rmdes/indiekit-deploy-server` image (the `-full` variant is retired). Plugin choice lives in one file, `config/plugins.yaml` (deltas vs the registry defaults), not two package/config files kept in sync.
- **New `plugin-registry/` git submodule** — the shared plugin catalog + version pins, the same one `indiekit-cloudron` consumes. `scripts/compose-site.mjs` delegates to `plugin-registry/scripts/compose-core.mjs` so both deployments compose identically.
- **`make compose`** generates `.compiled/{package.json,indiekit.config.js,plugin-loadout.json}` from `config/plugins.yaml` + the registry + `config/indiekit.config.template.js` + the root `package.json` overrides. `make up` and `make build` run it first.
- **New Makefile targets:** `make compose`, `make plugin-list`, `make plugin-add KEY=…`, `make plugin-remove KEY=…`. **Removed:** `make up-full`, `make build-full`, `make restart-full`, `make logs-full`. `make init` now initializes both submodules and installs the compose deps.

### Config is now a build artifact

- `/data/config/indiekit.config.js` is composed from `config/indiekit.config.template.js` (with a `{{PLUGINS}}` placeholder) and **re-installed on every container boot** — no longer a first-run-only, hand-editable file. This guarantees a rebuilt image's plugin set always reaches the running app and prevents stale configs from referencing plugins the new image no longer installs (`ERR_MODULE_NOT_FOUND` crash loop). Customize via `config/plugins.yaml`, the template, and `.env`.

### Identity via site-config plugin

- Per-deployment identity/branding now comes from the always-on `@rmdes/indiekit-endpoint-site-config` plugin, seeded from `.env` (`SITE_NAME`, `AUTHOR_NAME`, `SITE_DESCRIPTION`, `SITE_TIMEZONE`, `SITE_LOCALE`) on first boot, then editable in the site-config admin UI.

### Version pins

- **Forked default plugins** (auth, posts, micropub, syndicate, files, share, frontend): pinned in the root `package.json` `overrides`.
- **Everything else:** pinned in `plugin-registry.yaml` (shared with `indiekit-cloudron`); move this repo's submodule pointer forward to adopt a bump.

### Removed files

- `docker-compose.full.yml`, `config/indiekit.config.js`, `config/indiekit.config.full.js`, `docker/indiekit/package.core.json`, `docker/indiekit/package.full.json`, `docker/caddy/Caddyfile.full`.

### CI

- `.github/workflows/build-images.yml` now runs `make compose` before the docker build (so `.compiled/` exists for the `COPY .compiled/…` step), builds the single `indiekit-deploy-server` image (dropped the `-full` matrix entry and the `PROFILE` build args), and reads the version tag from the root `package.json`.

> **Note:** the Ansible provisioning path has **not** yet been ported to the registry model — use the Docker Compose flow for now.

## 2026-05-08 — Migration system + plugin updates

Adds a one-shot static-site migration toolkit (Jekyll/Hugo/micro.blog → Indiekit) and brings every plugin to current versions. Documentation reorganized so plugin lists point to source-of-truth files instead of inline copies that drift.

### Migration System (NEW)

A Docker-only migration tool — no host-side Node or Python required — that converts existing static sites into Indiekit content layout while preserving old URLs via Caddy 301 redirects.

- New `migrator` service in `docker-compose.yml` (profile-gated to `migrate`)
- New `docker/migrator/Dockerfile` and image: `rmdes/indiekit-deploy-migrator`
- New `migration/` source tree with adapters for Hugo, Jekyll, and micro.blog (`migration/adapters/{hugo,jekyll,microblog}.mjs`), CLI bins (`migration/bin/{detect,convert,preview,apply}.mjs`), shared helpers (`migration/lib/`)
- New Caddy bind mount `./docker/caddy/migration-redirects` populated by `make migrate-apply`
- New Makefile targets: `make migrate-{build,detect,convert,preview,apply,shell}`
- See `migration/README.md` and `docs/migration-from-hugo.md`

**Status:** Hugo verified end-to-end on localhost; micro.blog migration path proven in production at `indiekit-cloudron/migrated-content/`; Jekyll adapter shipped but untested with real Jekyll content; Ghost / WordPress (WXR) / Eleventy-to-Eleventy adapters not started.

### Plugin Updates

Versions current as of this entry — `docker/indiekit/package.{core,full}.json` is authoritative going forward.

- **`@rmdes/indiekit-endpoint-activitypub`** 2.0.9 → **3.13.6** — Major release including Fedify 2.2.0, security patches (hono auth bypass, lodash code injection, path-to-regexp ReDoS, postcss prototype pollution), tombstone support for deleted actors, FEP-044f quote post vocabulary, Pixelfed attachment fix, Mastodon Client API
- **`@rmdes/indiekit-endpoint-microsub`** 1.0.33 → **1.0.61** — 28 patch versions
- **`@rmdes/indiekit-endpoint-conversations`** 2.1.2 → **2.4.3**
- **`@rmdes/indiekit-syndicator-bluesky`** 1.0.14 → **1.0.21**
- **`@rmdes/indiekit-endpoint-syndicate`** beta.34 → **beta.38**
- **`@rmdes/indiekit-endpoint-webmention-io`** 1.0.7 → **1.0.8**
- **`@rmdes/indiekit-endpoint-homepage`** 1.0.16 → **1.0.24**
- **`@rmdes/indiekit-endpoint-cv`** 1.0.19 → **1.0.26**

### New Plugins (Both Profiles)

- **`@rmdes/indiekit-startup-gate@1.0.0`** — Defers plugin background tasks until after the first Eleventy build completes, preventing memory contention during cold starts

### New Plugins (Core)

- **`@rmdes/indiekit-post-type-page@1.0.4`** — Slash pages (`/about`, `/now`, `/uses`)
- **`@rmdes/indiekit-endpoint-files@1.0.3`** — Multi-file upload support
- **`@rmdes/indiekit-endpoint-share@1.0.4`** — Share endpoint with type selection
- **`@rmdes/indiekit-endpoint-linkedin@1.0.5`** — LinkedIn OAuth endpoint
- **`@rmdes/indiekit-syndicator-linkedin@1.0.2`** — LinkedIn syndication

### New Plugins (Full)

- **`@rmdes/indiekit-endpoint-comments@1.0.16`** — Visitor comments via IndieAuth/RelMeAuth (replaces 1.0.0 from previous release)
- **`@rmdes/indiekit-endpoint-readlater@1.0.6`** — Save URLs for later consumption
- **`@rmdes/indiekit-endpoint-blogroll@1.0.24`** — Blog aggregation from OPML/Microsub
- **`@rmdes/indiekit-endpoint-podroll@1.0.14`** — Podcast aggregation

### Documentation

- Fact-checked `README.md` and `CLAUDE.md` against repo reality
- Replaced inline plugin lists with pointers to `docker/indiekit/package.{core,full}.json` (drift-resistant)
- Added dedicated **patches table** to `CLAUDE.md` with per-patch purpose (routes.js, error.js, indieauth.js)
- Added **migrator service** to architecture diagrams and Services table
- Documented the Compose 2.39+ profile gate quirk (`--profile redis` flag requirement)
- Removed lingering "Webmentions Proxy" plugin reference (deprecated, never installed in this repo)

## 2026-02-23 — Feature Parity with Cloudron Deployment

Brought the Docker Compose deployment up to feature parity with the Cloudron deployment (`indiekit-cloudron`), covering URL handling, webmention/conversation APIs, ActivityPub federation, and plugin versions.

### URL Handling (CRITICAL FIX)

- **Reversed Caddy URL redirect direction** — The redirect rules were backwards, sending canonical Indiekit URLs (`/notes/2026/02/22/slug/`) to the old `/content/` format. Now correctly redirects `/content/TYPE/YYYY-MM-DD-slug/` to `/TYPE/YYYY/MM/DD/slug/` (301), matching the Cloudron deployment. Applies to both `Caddyfile` and `Caddyfile.full`.

### Plugin Updates

- **`@rmdes/indiekit-endpoint-conversations`** 1.0.0 → **2.1.2** — Unified webmention/conversation API that aggregates webmention.io data with Bluesky/Mastodon/ActivityPub conversations
- **`@rmdes/indiekit-preset-eleventy`** beta.37 → **beta.38** — Improved permalink handling
- **`@rmdes/indiekit-syndicator-bluesky`** 1.0.12 → **1.0.14**
- **`@rmdes/indiekit-endpoint-syndicate`** beta.32 → **beta.34**
- **`@rmdes/indiekit-endpoint-microsub`** 1.0.31 → **1.0.33**
- **`@rmdes/indiekit-endpoint-webmention-io`** 1.0.5 → **1.0.7**
- **`@rmdes/indiekit-endpoint-homepage`** 1.0.15 → **1.0.16**
- **`@rmdes/indiekit-endpoint-cv`** 1.0.13 → **1.0.19**

### New Plugins (Full Profile)

- **`@rmdes/indiekit-endpoint-activitypub@2.0.9`** — Full ActivityPub federation, making the site an AP actor. Configured via env vars (`AP_HANDLE`, `AP_LOG_LEVEL`, etc.).
- **`@rmdes/indiekit-endpoint-comments@1.0.0`** — Comment system with admin dashboard and JF2 API.

### New Caddy Routes

- `/image/*` — Indiekit image resizing endpoint (thumbnails for `/files` and `/posts`)
- `/comments*` — Comments endpoint (full profile)
- `/activitypub*` — ActivityPub federation with CORS headers (full profile)
- `/nodeinfo/*` — Federation discovery with CORS (full profile)
- ActivityPub content negotiation — Requests with `Accept: application/activity+json` or `application/ld+json` are proxied to Indiekit for AS2 representations (full profile)

### Security Headers

- **CSP `connect-src`**: Added `https:` — allows the service worker to cache external avatars (Mastodon/Bluesky profile images). Without this, avatars fail on first load.
- **CSP `form-action`**: Added `https:` — allows form submissions to external OAuth providers.

### Feed Discovery

- Added **WebSub `Link` headers** on `/feed.xml` and `/feed.json` for hub discovery
- Added `/feed` → `/feed.xml` redirect (301)

### Eleventy Theme

- Updated `eleventy-site` submodule from `8d800e2` to `c7f2841` (50+ commits), including:
  - Auto-conversion of stale `/content/` permalinks in data cascade (`eleventyComputed.js`)
  - Webmention display fixes (deduplication, platform alignment, author-based dedup)
  - Conversations support (dual-fetch from conversations API)
  - Comment system components and recent-comments widget
  - ActivityPub badge and platform detection for interactions
  - Unfurl cards for rich link previews
  - Configurable CV page layout with builder support
  - No-JS graceful fallback

### Environment Template

- Added ActivityPub configuration section to `.env.example` (`AP_HANDLE`, `AP_LOG_LEVEL`, `AP_DEBUG`, `AP_DEBUG_PASSWORD`)
