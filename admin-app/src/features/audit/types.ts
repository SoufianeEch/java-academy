/** GET /api/admin/audit */
export type AuditEntry = {
  id: number;
  ts: string;
  action: string;
  target: string;
  source: string;
  reason: string;
  before: unknown;
  after: unknown;
  ipHash: string;
};
export type AuditResponse = { ok: boolean; count: number; entries: AuditEntry[] };
