// Shared business logic imported by BOTH surfaces:
//   • Pages Functions  (site/functions/api/*.js)  → request/response handlers
//   • the cron Worker  (sync-worker/index.js)     → scheduled handler
// Keep all reusable logic here so the two never drift. `env` carries the D1
// binding plus vars/secrets in both contexts.

export async function listItems(env) {
  const { results } = await env.DB.prepare(
    "SELECT id, name, created_at FROM items ORDER BY created_at DESC"
  ).all();
  return results;
}

export async function createItem(env, name) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await env.DB.prepare(
    "INSERT INTO items (id, name, created_at) VALUES (?, ?, ?)"
  ).bind(id, name, now).run();
  return { id, name, created_at: now };
}

// Entry point called from the cron Worker's scheduled() handler.
export async function runScheduled(env) {
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM items").first();
  return { items: row.n, ran_at: new Date().toISOString() };
}
