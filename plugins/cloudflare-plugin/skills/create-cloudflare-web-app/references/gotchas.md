# Deep dive: architecture, gotchas, and operations

Reference material for the `create-cloudflare-web-app` skill. Load this when
debugging a deploy, wiring secrets/cron/webhooks, or explaining the architecture
in depth. The core workflow lives in `SKILL.md`; this file holds the detail.

## Why two Cloudflare resources

Pages Functions cannot run on a schedule — there are no cron triggers for Pages.
So a scheduled job requires a **standalone Worker** as a second, separately
deployed resource. The two resources coordinate only through:

1. a **shared D1 database** (same `database_id` in both wrangler.toml files), and
2. **shared source files** — the Worker imports business logic from the Pages
   tree via a relative path (`../site/functions/lib/core.js`).

A Pages project (`<name>`) and a Worker (`<name>-cron`) appear as two entries in
the Cloudflare dashboard. This is expected.

## The frameworkless contract

- **Worker**: `export default { async scheduled(event, env, ctx) {} }`. Add
  `async fetch(request, env, ctx)` to the same object to also serve HTTP. No
  router/framework is used; for many routes people add Hono, but the default
  setup does not.
- **Pages Functions**: file-based routing. A file at `functions/api/foo.js`
  serves `/api/foo`; `functions/api/foo/[id].js` serves `/api/foo/:id` with the
  segment in `context.params.id`. Each file exports `onRequestGet`,
  `onRequestPost`, `onRequestPatch`, `onRequestDelete`, or a catch-all
  `onRequest`. The `functions/lib/` directory is convention-only (not routed) —
  put shared modules there.
- **Astro**: `output: 'static'` only. It builds `dist/` and never executes at
  request time. It is not involved in the API at all.

## The shared-code import trick

The Worker has **no `package.json` and no `node_modules`**. Wrangler bundles it
with esbuild at deploy, following `import { x } from "../site/functions/lib/..."`
into the Pages tree and resolving any npm deps from `site/node_modules`. This is
why the worker lives as a sibling of `site/`.

Rule: **all reusable logic goes in `site/functions/lib/`**; both the Functions
and the Worker import from there. One source of truth, zero duplication, no
published package.

Cleaner alternative for a brand-new repo: hoist shared code to a top-level
`shared/` directory and have both `site/functions/*` and `sync-worker/index.js`
import from `../shared/` / `../../shared/`. The under-`site/` layout is only an
artifact of the API being built first. Either works; keep one convention.

## Secrets vs vars

- **Non-secret config** → `[vars]` in wrangler.toml (committed).
- **Secrets** → never in wrangler.toml.
  - Local dev: a gitignored `.dev.vars` file (KEY=value lines) in the dir where
    `wrangler dev` / `wrangler pages dev` runs. The Pages app reads
    `site/.dev.vars`; the Worker reads `sync-worker/.dev.vars`.
  - Production Pages: `wrangler pages secret put NAME --project-name <name>`.
  - Production Worker: `wrangler secret put NAME` run inside `sync-worker/`.
- **Pages and Workers have separate secret stores even when they share a DB.**
  Set the secret in both places if both surfaces need it.

## D1 operations

- Create once: `wrangler d1 create <name>-db` → copy the `database_id` into both
  wrangler.toml files (replacing `__DATABASE_ID__`).
- Migrations are plain `.sql` files run explicitly — there is no auto-migrate:
  - `wrangler d1 execute <name>-db --remote --file=migrations/0001_init.sql -y`
  - `wrangler d1 execute <name>-db --local  --file=migrations/0001_init.sql -y`
- **`--local` and `--remote` are different databases.** `wrangler pages dev` and
  `wrangler dev` bind a LOCAL sqlite copy under `.wrangler/`. Apply every
  migration to both; do not be surprised when locally-inserted rows are absent
  in production (and vice versa).
- Inspect: `wrangler d1 execute <name>-db --remote --command "SELECT ..." --json`.

## Deploy

- Pages + Functions: from `site/`, `npm run deploy`
  (= `astro build && wrangler pages deploy dist/ --commit-dirty=true`). The
  `functions/` dir is auto-discovered and deployed with the static assets — no
  separate step.
- Worker: from `sync-worker/`, `npx wrangler deploy`.

## Local development

- App: `cd site && npm run build && npx wrangler pages dev dist/` — serves the
  static build AND the Functions, with a local D1 binding.
- Worker cron cannot be hit by URL (`workers_dev = false`). Test the scheduled
  handler with: `npx wrangler dev --test-scheduled` then
  `curl "http://localhost:8787/__scheduled?cron=0+13+*+*+*"` (port as printed).

## `waitUntil` for background work in Functions

`context.waitUntil(promise)` lets a Function return a response immediately and
finish work afterward (acking a webhook, then syncing). Its budget is short
(~30s after the response). Anything longer must persist a checkpoint BEFORE the
slow part, or run on the cron Worker, whose scheduled-handler budget is generous
(~15 min). Do NOT put long/expensive work inline in a `waitUntil` that also owns
a cursor/checkpoint write — a kill mid-flight loses the checkpoint.

## Auth in front of a private app (optional)

For a private app, put Cloudflare Zero Trust **Access** in front of the Pages
domain (email-PIN or SSO). For machine callbacks that must bypass the login wall
(e.g. a payment/data webhook), create a **path-scoped Access bypass app**
covering only that path (e.g. `app.example.com/api/webhook`) and verify the
caller's signature inside the Function instead. Never bypass Access for a path
without independent in-Function verification.

## Deploy-blocking gotchas (the ones that waste an hour)

1. **A `CLOUDFLARE_API_TOKEN` env var silently overrides `wrangler login`.**
   If the shell (or a sourced project `.env`) exports `CLOUDFLARE_API_TOKEN`
   and that token lacks Pages/Workers scopes, every deploy fails with
   `Authentication error [code: 10000]` and the cause is non-obvious. Fix:
   `unset CLOUDFLARE_API_TOKEN` (or run `env -u CLOUDFLARE_API_TOKEN wrangler ...`)
   before deploying when relying on the OAuth login.

2. **Pin Wrangler to a known-good version.** The skill templates pin
   `wrangler@^4.79`. A newer line once broke account/`whoami` resolution against
   an OAuth grant. Pin so a transitive bump cannot break deploys; upgrade
   deliberately.

3. **`nodejs_compat` is required in BOTH wrangler.toml files** the moment any
   import pulls a Node built-in or the Anthropic SDK. Missing it → cryptic
   module-resolution failures at deploy/runtime.

4. **`pages_build_output_dir` vs `main`.** A Pages config has
   `pages_build_output_dir` and no `main`; a Worker config has `main` and no
   `pages_build_output_dir`. Mixing them confuses Wrangler about the resource
   type.

## Optional add-ons (same stack)

- **Anthropic SDK in a Function/Worker**: `npm i @anthropic-ai/sdk` in `site/`,
  set `ANTHROPIC_API_KEY` as a secret, `import Anthropic from "@anthropic-ai/sdk"`.
  Requires `nodejs_compat` (already set).
- **Custom domain**: attach in the Pages project's Custom Domains; Cloudflare
  manages the cert. For an apex/subdomain in a CF-managed zone, add the
  CNAME/record to `<name>.pages.dev`.
