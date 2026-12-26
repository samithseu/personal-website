# Personal Website

My digital space for projects, credentials, and links: <a href="https://samith.dev">samith.dev</a>

## Technologies

- Nuxt 4 (zero-JS static prerendered Edge HTML with `features.inlineStyles: true` and `features.noScripts: "production"`)
- Tailwind CSS v4 (native CSS `@media (prefers-color-scheme: dark)`)
- `@nuxt/fonts` (`Geist Mono`) and `@nuxtjs/seo` (`robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `index.md`)

## Fresh Projects Without Runtime APIs

- `pnpm sync:projects` fetches public and private owner repos tagged `project` (stripping `sourceUrl: null` for private repos), writes `shared/data/projects.json`, and always writes its SHA-256 digest to `public/projects-hash.txt`.
- `.github/workflows/sync-projects.yml` runs every 30 minutes via `scripts/check-projects-update.mjs` (sparse checkout of `scripts/`, zero `pnpm install`), compares fresh GitHub SHA-256 against `https://samith.dev/projects-hash.txt`, and calls `POST` to `VERCEL_DEPLOY_HOOK_URL` only when projects change.
- `/logos/[filename]?color=<hex>` serves bundled SVGs from `server/assets/svg/` with filename validation, color rewrite, CSP sandbox, and caching.

## Development

```bash
pnpm install
pnpm sync:projects
pnpm check:projects
pnpm test
pnpm typecheck
pnpm dev
pnpm build
```
