/** API response types shared by several features (verified against the running API). */
export type Review = {
  id: string; created_at: string; rating: number; course: string; category: string; module: string;
  email: string; author: string; user_type: string; ip_hash: string; message: string; page_url: string;
  blockedEmail: boolean; blockedIp: boolean;
};
export type ReviewsResponse = { ok: boolean; count: number; reviews: Review[] };

export type AuditEntry = { id: number; ts: string; action: string; target: string; source: string; reason: string; before: unknown; after: unknown; ipHash: string };
export type AuditResponse = { ok: boolean; count: number; entries: AuditEntry[] };

export type Alert = { id: string; severity: string; title: string; detail: string; targetTab?: string; metric?: string };
export type AlertsConfig = {
  enabled: boolean; webhookUrl: string; hasWebhook: boolean; cooldownMin: number;
  thresholds: { errorRate5xxPct: number; ramPct: number; mysqlFailPct: number; failedOtp24h: number; storageMb: number };
};
export type AlertsResponse = { ok: boolean; count: number; alerts: Alert[]; config: AlertsConfig };
