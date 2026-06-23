---
name: create-cloudflare-web-app
description: This skill should be used when the user asks to "create a Cloudflare web app", "start a new Cloudflare project", "scaffold a Cloudflare Pages app", "set up Cloudflare Pages with Functions and D1", "add a cron Worker", "spin up a new web app on Cloudflare", or "scaffold an Astro + D1 app with a cron job", or wants a new web app on the Astro (static) + Cloudflare Pages Functions + D1 + scheduled Worker stack. Provides the exact project layout, config templates, a scaffold script, and the deploy gotchas.
---

# Create Cloudflare Web App

Scaffold and deploy a new web app on a specific, battle-tested Cloudflare stack:
**Astro (static frontend) + Cloudflare Pages Functions (API) + D1 (SQLite) + a
standalone cron Worker**, all deployed with **Wrangler**.

## The one thing to know up front

There is **no framework** on the Worker, and effectively none on the backend:

- The cron Worker is a **bare ES-modules Worker** — `export default { scheduled }`.
- The HTTP API is **Cloudflare Pages Functions** — file-based routing, one
  exported `onRequest<Method>` per file. Also frameworkless.
- **Astro** is the only framework, and only to build the static frontend
  (`output: 'static'`); it never runs at request time.

When asked "what framework," the honest answer is "none on the Worker/API; Astro
for the static frontend."

## Architecture: two resources, one database

```
┌─────────────────────────────────────┐     ┌──────────────────────────┐
│ Pages project   (site/)             │     │ Worker  (sync-worker/)   │
│  • Astro static frontend → dist/    │     │  • cron trigger only     │
│  • Pages Functions API (functions/) │     │  • scheduled() handler   │
│  • D1 binding "DB"                  │     │  • D1 binding "DB"       │
└──────────────────┬──────────────────┘     └────────────┬─────────────┘
                   └──────────────┬───────────────────────┘
                                  ▼
                      ┌────────────────────────┐
                      │  D1 database (SQLite)   │  created once; same id
                      └────────────────────────┘  in both wrangler.toml
```

Two separately-deployed Cloudflare resources (`<name>` Pages project and
`<name>-cron` Worker). They coordinate only through (1) the shared D1 database
and (2) shared source — the Worker imports logic from the Pages tree. Pages
Functions cannot run on a schedule, which is the entire reason the Worker exists
as a second resource.

## How to use this skill

### Step 1 — Scaffold

Run the bundled scaffold script (in this skill's `scripts/` directory). It lays
down the exact layout and config/boilerplate with the project name substituted,
leaving a `__DATABASE_ID__` placeholder in the two wrangler configs:

```bash
bash scripts/scaffold.sh <project-name> [target-dir]
```

It creates:

```
<name>/
├── .gitignore
├── site/
│   ├── wrangler.toml              # Pages config (pages_build_output_dir, D1 binding)
│   ├── package.json              # scripts incl. `deploy`; wrangler pinned ^4.79
│   ├── astro.config.mjs          # output: 'static'
│   ├── .dev.vars.example         # local-secrets template
│   ├── src/pages/index.astro
│   ├── public/                   # static assets (Astro convention)
│   ├── migrations/0001_init.sql
│   └── functions/
│       ├── api/hello.js          # GET/POST  /api/hello
│       ├── api/items/[id].js     # GET/DELETE /api/items/:id  (dynamic segment)
│       └── lib/core.js           # shared logic — imported by BOTH surfaces
└── sync-worker/
    ├── wrangler.toml             # Worker config (main, [triggers] crons, D1)
    └── index.js                  # export default { scheduled } — imports ../site/functions/lib/core.js
```

The script does NOT run npm/wrangler/D1 — those need auth and judgment. It prints
the follow-up commands; do not skip the `unset CLOUDFLARE_API_TOKEN` note in
Step 3.

### Step 2 — Install + create the database

```bash
cd <name>/site && npm install
wrangler login                      # see the CLOUDFLARE_API_TOKEN gotcha below first
wrangler d1 create <name>-db        # copy the printed database_id ...
```

Paste the `database_id` over `__DATABASE_ID__` in **both** `site/wrangler.toml`
and `sync-worker/wrangler.toml`.

### Step 3 — Migrate, run, deploy

```bash
# from site/ — apply schema to BOTH databases (local and remote are separate)
wrangler d1 execute <name>-db --remote --file=migrations/0001_init.sql -y
wrangler d1 execute <name>-db --local  --file=migrations/0001_init.sql -y

npm run build && npx wrangler pages dev dist/     # local dev (local D1 copy)
npm run deploy                                    # deploy Pages + Functions
cd ../sync-worker && npx wrangler deploy          # deploy the cron Worker
```

## Working in the codebase afterward

- **Add an API route**: create `site/functions/api/<path>.js` exporting
  `onRequestGet` / `onRequestPost` / `onRequestPatch` / `onRequestDelete`.
  `[param].js` is a dynamic segment, read via `context.params.param`. Access the
  database through `env.DB` (D1 prepared statements:
  `env.DB.prepare(sql).bind(...).all()/.first()/.run()`).
- **Add shared logic**: put it in `site/functions/lib/` and import it from both
  the Functions and `sync-worker/index.js`. Keep one source of truth there.
- **Change the schedule**: edit `crons` in `sync-worker/wrangler.toml` (UTC),
  redeploy the worker.
- **Add a migration**: new `migrations/000N_*.sql`, run `--remote` and `--local`.

## Deploy-blocking gotchas (read before deploying)

1. **`unset CLOUDFLARE_API_TOKEN` before wrangler if the shell exports one.** An
   exported `CLOUDFLARE_API_TOKEN` silently overrides `wrangler login`; if it
   lacks Pages/Workers scopes, deploys fail with `Authentication error
   [code: 10000]` for non-obvious reasons. Prefer `wrangler login` (OAuth) and
   clear the env var, or `env -u CLOUDFLARE_API_TOKEN wrangler ...`.
2. **`nodejs_compat` must be in both wrangler.toml files** (already in the
   templates) whenever an import uses a Node built-in or the Anthropic SDK.
3. **Local vs remote D1 are different databases** — apply every migration to
   both; locally-inserted rows are not in production.
4. **Secrets are not in wrangler.toml** — local `.dev.vars`; production via
   `wrangler pages secret put` (Pages) and `wrangler secret put` (Worker, run in
   `sync-worker/`). The two surfaces have separate secret stores.
5. **Pin Wrangler** (templates use `^4.79`); upgrade deliberately, not via a
   transitive bump.

## Bundled resources

- **`scripts/scaffold.sh`** — lays down the full project from the asset
  templates with name substitution. Run first.
- **`assets/`** — the exact source-of-truth templates the script copies
  (`site-wrangler.toml`, `worker-wrangler.toml`, `worker-index.js`, `lib-core.js`,
  `function-hello.js`, `function-item.js`, `astro.config.mjs`, `site-package.json`,
  `index.astro`, `migration-0001.sql`, `dev.vars.example`, `gitignore`). Edit
  these to evolve the default scaffold.
- **`references/gotchas.md`** — deep dive: why two resources, the shared-code
  import mechanics, secrets/D1/deploy operations, `waitUntil` budgets, local cron
  testing, optional Access auth + webhook bypass, and the full gotcha list. Load
  it when debugging a deploy or wiring cron/secrets/webhooks.
