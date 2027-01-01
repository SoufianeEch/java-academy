/** Shapes verified against the running API: /admin/overview, /admin/alerts, /admin/audit, /admin/reviews. */
export type SeriesPoint = { key: string; label: string; count: number };

export type Overview = {
  ok: boolean;
  server: {
    online: boolean;
    power: { online: boolean; message: string; updatedAt: string | null };
    uptimeSec: number;
    memoryMb: number;
    java: { ok: boolean; version: string; error: string | null };
    lsp: { available: boolean; activeSessions: number; maxSessions: number };
    sql: { engine: string };
  };
  live: { windowSec: number; activeUsers: number; activeUsersTotal: number; byPage: Record<string, number>; byCountry: { country: string; count?: number }[] };
  traffic: {
    totalRequests: number;
    byPage: Record<string, number>;
    byStatus: Record<"2xx" | "3xx" | "4xx" | "5xx", number>;
    series: Record<"24h" | "7d" | "30d" | "1y", SeriesPoint[]>;
  };
  reviews: { total: number; avgRating: number; distribution: Record<"1" | "2" | "3" | "4" | "5", number> };
  users: { total: number; verified: number; guests: number };
  blocked: { emails: number; ips: number };
};
