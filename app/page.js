"use client";
import { useEffect, useRef, useState } from "react";
import { PROFILE as P } from "../lib/profile";

const Avatar = ({ size }) => (
  <img className="avatar" src="/avatar.jpg" alt="" style={{ width: size, height: size }} />
);
const short = (s) => s.split(" ")[0];
const fmtDate = (d) => {
  if (!d) return "";
  const [y, m, day] = d.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString("en-US", { month: "long", day: "numeric" });
};

function Carousel({ images, alt }) {
  const ref = useRef(null);
  const [i, setI] = useState(0);
  if (!images?.length) return <div className="slide empty-img" />;
  const go = (n) => {
    const el = ref.current; if (!el) return;
    const t = Math.max(0, Math.min(images.length - 1, n));
    el.scrollTo({ left: t * el.clientWidth, behavior: "smooth" });
  };
  return (
    <div className="car">
      <div className="track" ref={ref} onScroll={(e) => setI(Math.round(e.target.scrollLeft / e.target.clientWidth))}>
        {images.map((src, k) => <img key={k} className="slide" src={src} alt={alt} draggable={false} />)}
      </div>
      {images.length > 1 && (
        <>
          {i > 0 && <button className="nav l" onClick={() => go(i - 1)}>‹</button>}
          {i < images.length - 1 && <button className="nav r" onClick={() => go(i + 1)}>›</button>}
          <div className="cnt">{i + 1}/{images.length}</div>
        </>
      )}
      {images.length > 1 && <div className="dotsrow">{images.map((_, k) => <i key={k} className={k === i ? "on" : ""} />)}</div>}
    </div>
  );
}

export default function Page() {
  const [posts, setPosts] = useState(null);
  const [err, setErr] = useState("");
  const [openId, setOpenId] = useState(null);
  const [asking, setAsking] = useState(false);
  const [fb, setFb] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [spin, setSpin] = useState(false);
  const key = typeof window !== "undefined" ? new URLSearchParams(location.search).get("key") : null;
  const q = key ? `?key=${encodeURIComponent(key)}` : "";

  const load = () => {
    setSpin(true);
    return fetch(`/api/posts${q}`).then(async (r) => {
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
      const r = await fetch(`/api/posts/${open.id}${q}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, feedback: fb }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setPosts((ps) => ps.map((p) => (p.id === d.id ? { ...p, status: d.status, feedback: d.feedback } : p)));
      setAsking(false); setFb("");
      flash(action === "approve" ? "✓ Aprobado" : action === "unapprove" ? "Aprobación quitada" : "✓ Feedback enviado");
      if (action === "approve") setTimeout(close, 700);
    } catch (e) { flash("No se pudo guardar"); }
    setBusy(false);
  }

  if (err && !posts) return <div className="wrap err">No se pudo cargar el feed. {err}</div>;
  if (!posts) return <div className="wrap empty">Cargando…</div>;
  const pending = posts.filter((p) => p.status === "In review").length;

  return (
    <div className="wrap">
      <div className="topbar">
        <button className="refresh" onClick={load} title="Actualizar"><span className={spin ? "spin" : ""}>↻</span> Refresh</button>
      </div>
      <header className="profile">
        <Avatar size={86} />
        <div className="pinfo">
          <div className="uname">{P.username} <span className="dots">···</span></div>
          <div className="pname">{P.name}</div>
          <div className="stats">
            <span><b>{posts.length}</b> publicaciones</span>
            <span><b>{P.followers}</b> seguidores</span>
            <span><b>{P.following}</b> seguidos</span>
          </div>
        </div>
      </header>
      <div className="bio">
        <div className="cat">{P.category}</div>
        <div>{P.bio}</div>
        <div className="plink">🔗 {P.link}</div>
      </div>
      <div className="pbtns"><span>Siguiendo ⌄</span><span>Mensaje</span></div>
      <div className="hls">
        {P.highlights.map((h) => (
          <div key={h.label} className="hl"><i style={{ background: h.color }} />{h.label}</div>
        ))}
      </div>
      <div className="divider" />
      {pending > 0 && <div className="pending">{pending} {pending === 1 ? "post" : "posts"} para revisar</div>}
      {posts.length === 0 && <div className="empty">Todavía no hay posts.</div>}
      <div className="grid">
        {posts.map((p) => (
          <button key={p.id} className="cell" onClick={() => setOpenId(p.id)} title={p.title}>
            {p.image ? <img src={p.image} alt={p.title} /> : null}
            {p.images?.length > 1 && <span className="multi">❐</span>}
            <span className={`badge s-${short(p.status)}`}>{p.status}</span>
          </button>
        ))}
      </div>

      {open && (
        <div className="back" onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="post">
            <div className="ph-top"><Avatar size={28} /><b>{P.username}</b><button className="close" onClick={close}>×</button></div>
            <div className="media">
              <Carousel images={open.images} alt={open.title} />
              {asking && (
                <div className="ask">
                  <div className="askbox">
                    <div className="askt">¿Qué cambiarías?</div>
                    <textarea autoFocus value={fb} onChange={(e) => setFb(e.target.value)} placeholder="Ej: me encanta, pero cambiemos el descuento a 15%…" />
                    <div className="askb">
                      <button className="lnk" onClick={() => setAsking(false)}>Cancelar</button>
                      <button className="send" disabled={busy || !fb.trim()} onClick={() => act("changes")}>{busy ? "…" : "Enviar"}</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="icons"><span>♡</span><span>◯</span><span>⟲</span><span>➤</span><span className="sv">⚑</span></div>
            <div className="cap"><b>{P.username}</b>{open.caption}</div>
            <div className="meta">{fmtDate(open.date)}</div>
            <div className="chips">
              <span className={`chip s-${short(open.status)}`}>{open.status}</span>
              <span className="chip fmt">{open.format}</span>
            </div>
            {open.feedback && <div className="fb">{open.feedback}</div>}
            <div className="actions">
              <button className="btn" disabled={busy} onClick={() => setAsking(true)}>✎ Pedir cambios</button>
              {open.status === "Approved" ? (
                <button className="btn undo" disabled={busy} onClick={() => act("unapprove")}>↺ Quitar aprobación</button>
              ) : (
                <button className="btn primary" disabled={busy} onClick={() => act("approve")}>✓ Aprobar</button>
              )}
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
