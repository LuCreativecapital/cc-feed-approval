import { updatePost, checkKey } from "../../../../lib/notion";
export async function POST(req, { params }) {
  if (!checkKey(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const body = await req.json();
  if (!["approve", "unapprove", "changes"].includes(body.action)) return Response.json({ error: "bad action" }, { status: 400 });
  try { return Response.json(await updatePost(id, body)); }
  catch (e) { return Response.json({ error: e.message }, { status: 500 }); }
}
