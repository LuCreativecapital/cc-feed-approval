import { listPosts, checkKey, sourceFrom } from "../../../lib/notion";
export const dynamic = "force-dynamic";
export async function GET(req) {
  if (!checkKey(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  try { return Response.json(await listPosts(sourceFrom(req))); }
  catch (e) { return Response.json({ error: e.message }, { status: 500 }); }
}
