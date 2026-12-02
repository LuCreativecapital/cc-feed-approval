"use client";
import { useEffect, useState } from "react";

const short = (s) => s.split(" ")[0];

export default function Page() {
  const [posts, setPosts] = useState(null);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(null);
  const [mode, setMode] = useState("view");
  const [fb, setFb] = useState("");
  const [busy, setBusy] = useState(false);
  const key = typeof window !== "undefined" ? new URLSearchParams(location.search).get("key") : null;
  const q = key ? `?key=${encodeURIComponent(key)}` : "";

  const load = () =>
    fetch(`/api/posts${q}`).then(async (r) => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Error");
      setPosts(d);
    }).catch((e) => setErr(e.message));

  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);

  async function act(action) {
    setBusy(true);
    try {
      const r = await fetch(`/api/posts/${open.id}${q}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, feedback: fb }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setPosts((ps) => ps.map((p) => (p.id === d.id ? { ...p, ...d, image: p.image } : p)));
      close();
    } catch (e) { alert("No se pudo guardar: " + e.message); }
    setBusy(false);
  }
  const close = () => { setOpen(null); setMode("view"); setFb(""); };

  if (err) return <div className="wrap err">No se pudo cargar el feed. {err}</div>;
  if (!posts) return <div className="wrap empty">Cargando…</div>;
  const pending = posts.filter((p) => p.status === "In review").length;

  return (
    <div className="wrap">
      <div className="head"><b>Feed preview</b><span className="count">{pending} para revisar</span></div>
      {posts.length === 0 && <div className="empty">Todavía no hay posts.</div>}
      <div className="grid">
        {posts.map((p) => (
          <button key={p.id} className="cell" onClick={() => setOpen(p)} title={p.title}>
            {p.image ? <img src={p.image} alt={p.title} /> : null}
            <span className={`badge s-${short(p.status)}`}>{p.status}</span>
          </button>
        ))}
      </div>

      {open && (
        <div className="back" onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="phone">
            <div className="ph-top"><span className="av" />creativecapital<button className="close" onClick={close}>×</button></div>
            {open.image && <img src={open.image} alt={open.title} />}
            <div className="icons">♡ ◯ ➤</div>
            <div className="cap"><b>creativecapital</b>{open.caption}</div>
            <div className="meta">{open.format}{open.date ? ` · ${open.date}` : ""} · {open.status}</div>
            {open.feedback && <div className="fb">Último feedback: {open.feedback}</div>}
            {mode === "changes" ? (
              <>
                <textarea autoFocus placeholder="¿Qué te gustaría cambiar?" value={fb} onChange={(e) => setFb(e.target.value)} />
                <div className="actions">
                  <button className="btn" onClick={() => setMode("view")}>Cancelar</button>
                  <button className="btn primary" disabled={busy || !fb.trim()} onClick={() => act("changes")}>Enviar</button>
                </div>
              </>
            ) : (
              <div className="actions">
                <button className="btn" onClick={() => setMode("changes")}>Pedir cambios</button>
                <button className="btn primary" disabled={busy} onClick={() => act("approve")}>Aprobar</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
