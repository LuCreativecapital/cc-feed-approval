"use client";
const OPTS = [
  ["all", "Todos los estados"],
  ["Draft", "Borrador"],
  ["In review", "Pendiente"],
  ["Changes requested", "Revisión"],
  ["Approved", "Aprobado"],
  ["Scheduled", "Programado"],
  ["Posted", "Publicado"],
];
export const applyFilter = (posts, f) => (f === "all" ? posts : posts.filter((p) => p.status === f));
export default function StatusFilter({ value, onChange, posts }) {
  const count = (k) => (k === "all" ? posts.length : posts.filter((p) => p.status === k).length);
  return (
    <label className="sf">
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Filtrar por estado">
        {OPTS.map(([k, t]) => <option key={k} value={k}>{t} ({count(k)})</option>)}
      </select>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>
    </label>
  );
}
