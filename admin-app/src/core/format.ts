const nf = new Intl.NumberFormat("fr-FR");
const dtf = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });
const df = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" });

export const fmtNumber = (n: number | null | undefined) => (typeof n === "number" && Number.isFinite(n) ? nf.format(n) : "–");

export function fmtDateTime(iso: string | null | undefined) {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? dtf.format(t) : "–";
}

export function fmtDate(iso: string | null | undefined) {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? df.format(t) : "–";
}

export function fmtDuration(sec: number | null | undefined) {
  if (typeof sec !== "number" || !Number.isFinite(sec)) return "–";
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d) return `${d} j ${h} h`;
  if (h) return `${h} h ${m} min`;
  if (m) return `${m} min`;
  return `${Math.floor(sec)} s`;
}

export function fmtRelative(iso: string | null | undefined, now = Date.now()) {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return "–";
  const s = Math.round((now - t) / 1000);
  if (s < 45) return "à l'instant";
  if (s < 3600) return `il y a ${Math.round(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.round(s / 3600)} h`;
  return `il y a ${Math.round(s / 86400)} j`;
}

export const fmtPct = (n: number | null | undefined, digits = 1) =>
  typeof n === "number" && Number.isFinite(n) ? `${n.toFixed(digits).replace(".", ",")} %` : "–";
