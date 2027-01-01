/**
 * Where the Node API lives. Same rule as js/core/env.js on the old pages: same origin locally and on Railway,
 * the Railway backend from GitHub Pages, and an `academy:api-base` localStorage override for testing.
 */
const REMOTE_API_BASE = "https://java-academy-production.up.railway.app";

function sameBackendHost(): boolean {
  const h = location.hostname.toLowerCase();
  return h === "localhost" || h === "127.0.0.1" || h === "::1" || h === "" || h.endsWith(".local") || h === "java-academy-production.up.railway.app";
}

export function apiBase(): string {
  try {
    const override = localStorage.getItem("academy:api-base");
    if (override && /^https?:\/\//i.test(override.trim())) return override.trim().replace(/\/+$/, "");
  } catch {
    /* storage blocked */
  }
  return sameBackendHost() ? "" : REMOTE_API_BASE;
}

/** Subset of GET /api/health used by the pages (same fields js/core/env.js reads). */
export type PlatformConfig = {
  ok?: boolean;
  flags?: Record<string, boolean>;
  appearance?: { defaultPalette?: string; defaultMonoFont?: string; defaultRadius?: string; enforceGlobal?: boolean; updatedAt?: string } | null;
  banner?: { enabled?: boolean; level?: string; text?: string; linkUrl?: string; linkLabel?: string } | null;
};

let configPromise: Promise<PlatformConfig | null> | undefined;

/**
 * GET /api/health once per page: the platform config (flags, banner, appearance) rides on the health probe, exactly
 * as on the old pages. Resolves to null when there is no backend (static preview) or the answer is not ok.
 */
export function platformConfig(): Promise<PlatformConfig | null> {
  configPromise ??= fetch(apiBase() + "/api/health", { headers: { Accept: "application/json" }, cache: "no-store" })
    .then((r) => (r.ok ? (r.json() as Promise<PlatformConfig>) : null))
    .then((data) => (data && data.ok ? data : null))
    .catch(() => null);
  return configPromise;
}
