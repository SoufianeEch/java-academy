/** GET /admin/health-matrix?hours=N (verified) and the `errors` of GET /admin/server-report (shape from server recordError()). */
export type RouteHealth = {
  route: string; requests: number; ok2xx: number; err4xx: number; err5xx: number;
  errorRate5xx: number; errorRateAll: number; avgMs: number; p50Ms: number; p95Ms: number; p99Ms: number;
};
export type HealthMatrix = { ok: boolean; windowHours: number; routes: RouteHealth[]; power: { online: boolean; message: string } };

export type ServerError = { id: string; ts: string; level: "crash" | "5xx" | "error" | "warn" | string; source: string; message: string; stack: string };
export type ServerReport = {
  ok: boolean;
  power: { online: boolean; message: string };
  process: { pid: number; nodeVersion: string; platform: string; uptimeSec: number; rssMb: number; heapUsedMb: number; heapTotalMb: number; externalMb: number };
  host: { cpus: number; loadAvg: number[]; totalMemMb: number; freeMemMb: number; usedMemPct: number };
  storageKb: Record<string, number>;
  errors: ServerError[];
};
