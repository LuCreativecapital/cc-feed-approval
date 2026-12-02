"use client";
import { useEffect, useRef, useState } from "react";
import { PROFILE as P } from "../lib/profile";
import StatusFilter, { applyFilter } from "../lib/StatusFilter";

const Avatar = ({ size }) => (
  <img className="avatar" src="/avatar.jpg" alt="" style={{ width: size, height: size }} />
);
const short = (s) => s.split(" ")[0];
const LABEL = { "Draft": "Borrador", "In review": "Pendiente", "Changes requested": "Revisión", "Approved": "Aprobado", "Scheduled": "Programado", "Posted": "Publicado" };
const label = (s) => LABEL[s] || s;
const Ic = {
  heart: <svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.4-9.3-9.2C1.4 7.7 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.2 4.3 6.8-1.8 4.8-9.3 9.2-9.3 9.2z"/></svg>,
  comment: <svg viewBox="0 0 24 24"><path d="M20.5 11.6a8.4 8.4 0 0 1-12.3 7.5L3.5 20.5l1.4-4.6A8.4 8.4 0 1 1 20.5 11.6z"/></svg>,
  send: <svg viewBox="0 0 24 24"><path d="M21.5 3.5 10.6 13.4M21.5 3.5l-6.9 17-4-7.1-7.1-4z"/></svg>,
  save: <svg viewBox="0 0 24 24"><path d="M18.5 20.5 12 15.6l-6.5 4.9V4.5a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1z"/></svg>,
  check: <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>,
  edit: <svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>,
  undo: <svg viewBox="0 0 24 24"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/></svg>,
  refresh: <svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>,
  close: <svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>,
  folder: <svg viewBox="0 0 24 24"><path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg>,
  link: <svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>,
};
const Tag = ({ status, solid }) => <span className={`tag ${solid ? "solid" : ""} s-${short(status)}`}><i />{label(status)}</span>;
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
  const [filter, setFilter] = useState("all");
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
        <button className="refresh" onClick={load} title="Actualizar"><span className={spin ? "spin" : ""}>{Ic.refresh}</span> Actualizar</button>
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
        <div className="plink">{Ic.link}{P.link}</div>
      </div>
      <div className="pbtns"><span>Siguiendo</span><span>Mensaje</span></div>
      <div className="divider" />
      <div className="ig-tools">
        {pending > 0 ? <div className="pending"><i />{pending} {pending === 1 ? "post pendiente" : "posts pendientes"} de aprobación</div> : <span />}
        <StatusFilter value={filter} onChange={setFilter} posts={posts} />
      </div>
      {applyFilter(posts, filter).length === 0 && <div className="empty">{posts.length ? "No hay posts con ese estado." : "Todavía no hay posts."}</div>}
      <div className="grid">
        {applyFilter(posts, filter).map((p) => (
          <button key={p.id} className="cell" onClick={() => setOpenId(p.id)} title={p.title}>
            {p.image ? <img src={p.image} alt={p.title} /> : null}
            {p.images?.length > 1 && <span className="multi"><svg viewBox="0 0 24 24"><rect x="7" y="3" width="14" height="14" rx="2"/><path d="M17 21H5a2 2 0 0 1-2-2V7"/></svg></span>}
            <Tag status={p.status} />
          </button>
        ))}
      </div>

      {open && (
        <div className="back" onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="post">
            <div className="ph-top"><Avatar size={28} /><b>{P.username}</b><button className="close" onClick={close} aria-label="Cerrar">{Ic.close}</button></div>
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
            <div className="icons">{Ic.heart}{Ic.comment}{Ic.send}<span className="sv">{Ic.save}</span></div>
            <div className="cap"><b>{P.username}</b>{open.caption}</div>
            <div className="meta">{fmtDate(open.date)}</div>
            <div className="chips">
              <Tag status={open.status} solid />
              <span className="chip fmt">{open.format}</span>
              {open.files && /^https:\/\//.test(open.files) && (
                <a className="chip filelink" href={open.files} target="_blank" rel="noopener noreferrer">{Ic.folder}Ver archivos</a>
              )}
            </div>
            {open.feedback && <div className="fb">{open.feedback}</div>}
            <div className="actions">
              <button className="btn" disabled={busy} onClick={() => setAsking(true)}>{Ic.edit}Pedir cambios</button>
              {open.status === "Approved" ? (
                <button className="btn undo" disabled={busy} onClick={() => act("unapprove")}>{Ic.undo}Quitar aprobación</button>
              ) : (
                <button className="btn primary" disabled={busy} onClick={() => act("approve")}>{Ic.check}Aprobar</button>
              )}
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
