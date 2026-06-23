// GET/POST  /api/hello
// Cloudflare Pages Functions: file path = route, one exported fn per method
// (onRequestGet / onRequestPost / onRequestPatch / onRequestDelete / onRequest).
// Shared logic is imported from ../lib (the lib/ dir is NOT routed).
import { listItems, createItem } from "../lib/core.js";

export async function onRequestGet({ env }) {
  const items = await listItems(env);
  return Response.json({ ok: true, items });
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 });
  }
  const name = (body.name ?? "").toString().trim();
  if (!name) return Response.json({ error: "name required" }, { status: 400 });
  const item = await createItem(env, name);
  return Response.json({ item }, { status: 201 });
}
