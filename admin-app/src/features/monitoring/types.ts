/** GET /api/admin/analytics, /traffic, /server-report, /security (verified against the running API). */
export type Analytics = {
  ok: boolean;
  series: { key: string; label: string; count: number; visitors: number }[];
  visitors: { liveActive: number; pageviews: number; uniqueVisitors: number; allTimeUniqueVisitors: number; allTimePageviews: number };
  traffic: { totalRequests: number; byStatus: Record<"2xx" | "3xx" | "4xx" | "5xx", number> };
  geo: { countries: { countryCode: string; country: string; requests: number; visitors: number }[] };
};

export type RecentRequest = {
  ts: string; method: string; path: string; status: number; ms: number; userType: string; email: string; country: string;
};
export type Traffic = { ok: boolean; totalRequests: number; recent: RecentRequest[] };

export type ServerReport = {
  ok: boolean;
  power: { online: boolean; message: string };
  services: { id: string; name: string; route: string; desc: string; enabled: boolean }[];
  process: { pid: number; nodeVersion: string; platform: string; uptimeSec: number; rssMb: number; heapUsedMb: number; heapTotalMb: number };
  host: { cpus: number; loadAvg: number[]; totalMemMb: number; freeMemMb: number; usedMemPct: number };
  storageKb: Record<string, number>;
};

export type SecurityEvent = { ts: string; event: string; email: string; ok: boolean; status: number; reason: string; countryCode: string };
export type Security = {
  ok: boolean;
  counts: Record<string, { total: number; failed: number }>;
  failedOtp: number;
  rateLimited: number;
  blockedHits: number;
  recent: SecurityEvent[];
};
