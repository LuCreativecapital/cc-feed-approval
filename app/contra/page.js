"use client";
import { useEffect, useState } from "react";
import { CONTRA as C } from "../../lib/profile";
import "./contra.css";

const LABEL = { "Draft": "Borrador", "In review": "Pendiente", "Changes requested": "Revisión", "Approved": "Aprobado", "Scheduled": "Programado", "Posted": "Publicado" };
const short = (s) => s.split(" ")[0];
const Tag = ({ status }) => <span className={`ct-tag s-${short(status)}`}><i />{LABEL[status] || status}</span>;
const fmtDate = (d) => {
  if (!d) return "";
  const [y, m, day] = d.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
};
const I = {
  check: <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>,
  edit: <svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>,
  undo: <svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/></svg>,
  close: <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>,
  refresh: <svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>,
  folder: <svg viewBox="0 0 24 24"><path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg>,
  pin: <svg viewBox="0 0 24 24"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>,
  chart: <svg viewBox="0 0 24 24"><path d="M6 19v-5M12 19V8M18 19v-9"/></svg>,
  share: <svg viewBox="0 0 24 24"><path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>,
  star: <svg viewBox="0 0 24 24" className="fill"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/></svg>,
};

export default function Contra() {
  const [posts, setPosts] = useState(null);
  const [err, setErr] = useState("");
  const [openId, setOpenId] = useState(null);
  const [asking, setAsking] = useState(false);
  const [fb, setFb] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [spin, setSpin] = useState(false);
  const [tab, setTab] = useState("all");
  const [limit, setLimit] = useState(8);
  const key = typeof window !== "undefined" ? new URLSearchParams(location.search).get("key") : null;
  const qs = (extra) => { const u = new URLSearchParams(extra); if (key) u.set("key", key); return "?" + u.toString(); };

  const load = () => {
    setSpin(true);
    return fetch(`/api/posts${qs({ src: "contra" })}`).then(async (r) => {
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Error");
      setPosts(d); setErr("");
    }).catch((e) => setErr(e.message)).finally(() => setSpin(false));
  };
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, []);
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape") asking ? setAsking(false) : close(); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  });

  const open = posts?.find((p) => p.id === openId);
  const close = () => { setOpenId(null); setAsking(false); setFb(""); };
  const flash = (t) => { setToast(t); setTimeout(() => setToast(""), 2200); };

  async function act(action) {
    setBusy(true);
    try {
      const r = await fetch(`/api/posts/${open.id}${qs({})}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, feedback: fb }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setPosts((ps) => ps.map((p) => (p.id === d.id ? { ...p, status: d.status, feedback: d.feedback } : p)));
      setAsking(false); setFb("");
      flash(action === "approve" ? "Aprobado" : action === "unapprove" ? "Aprobación quitada" : "Feedback enviado");
    } catch { flash("No se pudo guardar"); }
    setBusy(false);
  }

  if (err && !posts) return <div className="ct ct-empty">No se pudo cargar el feed. {err}</div>;
  if (!posts) return <div className="ct ct-empty">Cargando…</div>;

  const pending = posts.filter((p) => p.status === "In review" || p.status === "Changes requested").length;
  const shown = tab === "pending" ? posts.filter((p) => p.status === "In review" || p.status === "Changes requested")
    : tab === "approved" ? posts.filter((p) => ["Approved", "Scheduled", "Posted"].includes(p.status)) : posts;

  return (
    <div className="ct">
      <section className="ct-hero">
        <div className="ct-id">
          <div className="ct-avrow">
            <div className="ct-av"><img src="/avatar.jpg" alt="" /><i /></div>
            <div className="ct-badges"><span className="pro">PRO</span><span className="avail">Available ›</span></div>
          </div>
          <h1>{C.name}</h1>
          <p className="ct-tagline">{C.tagline}</p>
          <div className="ct-ctas">
            <span className="ct-msg">Message <b /></span>
            <span className="ct-round">{I.chart}</span>
            <span className="ct-round">{I.share}</span>
          </div>
          <div className="ct-stats">
            <div><b>{C.earned}</b><span>Earned</span></div>
            <div><b>{C.hired}</b><span>Hired</span></div>
            <div><b><span className="st">{I.star}</span>{C.rating}</b><span>Rating</span></div>
            <div><b>{C.followers}</b><span>Followers</span></div>
          </div>
          <div className="ct-expert"><span className="fr">F</span>{C.expert}</div>
        </div>
        <div className="ct-banner">
          <div className="grad" />
          <div className="band">{C.banner} <b>● CREATIVECAPITAL</b></div>
        </div>
      </section>

      <nav className="ct-tabs">
        <div className="l"><span className="on">Work</span><span>Posts</span><span>Services</span><span>About</span></div>
        <div className="r">
          <span className="loc">{I.pin}{C.location}</span>
          <button className="ct-refresh" onClick={load} title="Actualizar"><span className={spin ? "spin" : ""}>{I.refresh}</span></button>
        </div>
      </nav>

      <div className="ct-toolbar">
        <div className="ct-seg">
          {[["all", "Todos"], ["pending", `Pendientes${pending ? ` · ${pending}` : ""}`], ["approved", "Aprobados"]].map(([k, t]) => (
            <button key={k} className={tab === k ? "on" : ""} onClick={() => { setTab(k); setLimit(8); }}>{t}</button>
          ))}
        </div>
      </div>

      {shown.length === 0 && <div className="ct-empty">No hay proyectos acá.</div>}
      <div className="ct-grid">
        {shown.slice(0, limit).map((p) => (
          <button key={p.id} className="ct-card" onClick={() => setOpenId(p.id)}>
            <div className="ct-thumb">
              {p.image ? <img src={p.image} alt="" /> : <div className="ph">{p.title}</div>}
              <Tag status={p.status} />
            </div>
            <div className="ct-cap"><b>{p.title}</b><span>{fmtDate(p.date)}</span></div>
          </button>
        ))}
      </div>

      {shown.length > 8 && (
        <div className="ct-more">
          <span>{Math.min(limit, shown.length)} de {shown.length}</span>
          {limit < shown.length
            ? <button className="ct-btn ghost sm" onClick={() => setLimit((l) => l + 8)}>Mostrar más</button>
            : <button className="ct-btn ghost sm" onClick={() => setLimit(8)}>Mostrar menos</button>}
        </div>
      )}

      {open && (
        <div className="ct-back" onClick={(e) => e.target === e.currentTarget && close()}>
          <article className="ct-sheet">
            <header className="ct-sh-top">
              <img src="/avatar.jpg" alt="" className="mini" />
              <div className="who"><b>{C.name}</b><span>{fmtDate(open.date)} · {open.format}</span></div>
              <button className="ct-x" onClick={close} aria-label="Cerrar">{I.close}</button>
            </header>
            <div className="ct-sh-body">
              <h2>{open.title}</h2>
              <div className="ct-row"><Tag status={open.status} />
                {open.files && /^https:\/\//.test(open.files) && <a className="ct-files" href={open.files} target="_blank" rel="noopener noreferrer">{I.folder}Ver archivos</a>}
              </div>
              {open.caption && <p className="ct-desc">{open.caption}</p>}
              <div className="ct-media">
                {open.images?.length ? open.images.map((src, i) => <img key={i} src={src} alt="" />) : <div className="ph big">Sin imágenes todavía</div>}
              </div>
              {open.feedback && <div className="ct-fb"><b>Feedback</b>{open.feedback}</div>}
            </div>
            <footer className="ct-actions">
              <button className="ct-btn ghost" disabled={busy} onClick={() => setAsking(true)}>{I.edit}Pedir cambios</button>
              {open.status === "Approved"
                ? <button className="ct-btn soft" disabled={busy} onClick={() => act("unapprove")}>{I.undo}Quitar aprobación</button>
                : <button className="ct-btn dark" disabled={busy} onClick={() => act("approve")}>{I.check}Aprobar</button>}
            </footer>
            {asking && (
              <div className="ct-ask" onClick={(e) => e.target === e.currentTarget && setAsking(false)}>
                <div className="ct-askbox">
                  <b>¿Qué cambiarías?</b>
                  <textarea autoFocus value={fb} onChange={(e) => setFb(e.target.value)} placeholder="Contanos qué ajustar…" />
                  <div className="ct-askb">
                    <button className="ct-btn ghost sm" onClick={() => setAsking(false)}>Cancelar</button>
                    <button className="ct-btn dark sm" disabled={busy || !fb.trim()} onClick={() => act("changes")}>{busy ? "…" : "Enviar"}</button>
                  </div>
                </div>
              </div>
            )}
          </article>
        </div>
      )}
      {toast && <div className="ct-toast">{toast}</div>}
    </div>
  );
}
