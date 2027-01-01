/** GET /api/admin/users */
export type UserRow = {
  email: string;
  type: "verified" | "guest" | string;
  firstSeen: string;
  lastSeen: string;
  visitCount: number;
  reviewCount: number;
  requestCount: number;
  lastIpHash: string;
  returning: boolean;
  ipCount: number;
  ipChanged: boolean;
  ipLabel: string;
  sharedIp: boolean;
  sharedIpAccounts: number;
  blocked: boolean;
};
export type UsersResponse = { ok: boolean; count: number; users: UserRow[] };
