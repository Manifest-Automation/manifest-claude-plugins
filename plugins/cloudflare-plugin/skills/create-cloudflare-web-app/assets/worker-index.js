// Bare ES-modules Cloudflare Worker — NO framework.
// Cron-only: the `scheduled` handler fires on the schedule in wrangler.toml.
// Business logic is shared with the Pages Functions API through a relative
// import into the Pages tree, so there is one source of truth and no copy.
// Wrangler bundles this with esbuild at deploy, resolving deps from
// ../site/node_modules — this Worker has no package.json of its own.
import { runScheduled } from "../site/functions/lib/core.js";

export default {
  async scheduled(event, env, ctx) {
    // env carries the D1 binding (env.DB), [vars], and any secrets put via
    // `wrangler secret put`. ctx.waitUntil() extends the run for trailing work.
    const result = await runScheduled(env);
    console.log("cron run:", JSON.stringify(result));
  },

  // To make this an HTTP Worker too, add a fetch handler to this same object:
  // async fetch(request, env, ctx) { return new Response("ok"); }
};
