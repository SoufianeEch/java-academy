"use client";

import { useEffect, useState } from "react";
import type { Role } from "./feature";

export type SessionUser = { username: string; role: Role; permissions?: string[] };
type SessionInfo = { authenticated: boolean; user?: SessionUser; targets: { id: string; label: string }[]; target: string };

/** Current admin session (user, role, chosen target), fetched once per page load. */
export function useSession() {
  const [info, setInfo] = useState<SessionInfo | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/session", { cache: "no-store" })
      .then((r) => r.json() as Promise<SessionInfo>)
      .then((d) => alive && setInfo(d))
      .catch(() => alive && setInfo({ authenticated: false, targets: [], target: "" }));
    return () => { alive = false; };
  }, []);
  return info;
}
