const API = "https://api.notion.com/v1";
const headers = () => ({
  Authorization: `Bearer ${process.env.NOTION_TOKEN}`,
  "Notion-Version": "2022-06-28",
  "Content-Type": "application/json",
});

export function checkKey(req) {
  const need = process.env.ACCESS_KEY;
  if (!need) return true;
  return new URL(req.url).searchParams.get("key") === need;
}

const text = (p) => (p?.rich_text || p?.title || []).map((t) => t.plain_text).join("");

function toPost(page) {
  const p = page.properties;
  const images = ((p["Preview image"] || p["Image"])?.files || []).map((f) => f.file?.url || f.external?.url).filter(Boolean);
  if (!images.length && p["Image URL"]?.url) images.push(p["Image URL"].url);
  return {
    id: page.id,
    title: text(p["Post"]),
    status: p["Status"]?.select?.name || "Draft",
    format: p["Format"]?.select?.name || "Post",
    date: p["Publish date"]?.date?.start || null,
    caption: text(p["Caption"]),
    feedback: text(p[fbKey(p)]),
    images,
    files: p["Files"]?.url || null,
    image: images[0] || null,
  };
}

// Fixed allow-list of boards. Database IDs are not secret; the token is.
const SOURCES = {
  ig: () => process.env.NOTION_DATABASE_ID,
  contra: () => process.env.NOTION_CONTRA_DATABASE_ID || "2ac8ddcbc203823dbf3081aa3e22ca05",
};
export const sourceFrom = (req) => {
  const s = new URL(req.url).searchParams.get("src") || "ig";
  return SOURCES[s] ? s : "ig";
};

export async function listPosts(src = "ig") {
  const res = await fetch(`${API}/databases/${SOURCES[src]()}/query`, {
    method: "POST",
    headers: headers(),
    cache: "no-store",
    body: JSON.stringify({
      sorts: [{ property: "Publish date", direction: "descending" }, { property: "Order", direction: "ascending" }],
      page_size: 100,
    }),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = await res.json();
  return data.results.map(toPost);
}

const FB_NAMES = ["Feedback", "Client feedback"];
const fbKey = (props) => FB_NAMES.find((n) => props?.[n]) || "Feedback";

async function currentFeedback(id) {
  const r = await fetch(`${API}/pages/${id}`, { headers: headers(), cache: "no-store" });
  if (!r.ok) return { key: "Feedback", value: "" };
  const props = (await r.json()).properties;
  const key = fbKey(props);
  return { key, value: text(props[key]) };
}

export async function updatePost(id, { action, feedback }) {
  const day = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "America/Argentina/Buenos_Aires" });
  const cur = action === "changes" ? await currentFeedback(id) : { key: "Feedback", value: "" };
  const prev = cur.value;
  const entry = `@${day} · ${String(feedback || "").trim()}`;
  const all = (prev ? prev + "\n\n" : "") + entry;
  const props =
    action === "approve"
      ? { Status: { select: { name: "Approved" } } }
      : action === "unapprove"
      ? { Status: { select: { name: "In review" } } }
      : {
          Status: { select: { name: "Changes requested" } },
          [cur.key]: { rich_text: [{ text: { content: all.slice(-1900) } }] },
        };
  const res = await fetch(`${API}/pages/${id}`, {
    method: "PATCH",
    headers: headers(),
    body: JSON.stringify({ properties: props }),
  });
  if (!res.ok) throw new Error(await res.text());
  // Also leave the feedback as a comment on the row, so there is a history
  if (action === "changes" && feedback) {
    await fetch(`${API}/comments`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        parent: { page_id: id },
        rich_text: [{ text: { content: `💬 Cliente: ${String(feedback).slice(0, 1900)}` } }],
      }),
    }).catch(() => {});
  }
  return toPost(await res.json());
}
