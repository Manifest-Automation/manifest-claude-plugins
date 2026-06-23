// GET/DELETE  /api/items/:id
// [id].js is a DYNAMIC segment — the value arrives in context.params.id.
export async function onRequestGet({ env, params }) {
  const row = await env.DB.prepare("SELECT * FROM items WHERE id = ?")
    .bind(params.id).first();
  if (!row) return Response.json({ error: "Not found." }, { status: 404 });
  return Response.json({ item: row });
}

export async function onRequestDelete({ env, params }) {
  const res = await env.DB.prepare("DELETE FROM items WHERE id = ?")
    .bind(params.id).run();
  if (!res.meta.changes) return Response.json({ error: "Not found." }, { status: 404 });
  return Response.json({ deleted: true });
}
