"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError } from "./api";

type State<T> = { data: T | undefined; error: ApiError | undefined; loading: boolean; refreshing: boolean };

/**
 * Tiny data hook: fetch on mount, optional polling that pauses while the tab is hidden,
 * manual `refresh()`. Keeps the last good data visible while revalidating.
 */
export function useApi<T>(path: string | null, opts: { refreshMs?: number } = {}) {
  const [state, setState] = useState<State<T>>({ data: undefined, error: undefined, loading: true, refreshing: false });
  const alive = useRef(true);
  const { refreshMs } = opts;

  const load = useCallback(
    async (background: boolean) => {
      if (!path) return;
      setState((s) => ({ ...s, loading: !background && s.data === undefined, refreshing: background }));
      try {
        const data = await api.get<T>(path);
        if (alive.current) setState({ data, error: undefined, loading: false, refreshing: false });
      } catch (e) {
        if (alive.current) {
          setState((s) => ({ ...s, error: e instanceof ApiError ? e : new ApiError(String(e), 0), loading: false, refreshing: false }));
        }
      }
    },
    [path],
  );

  useEffect(() => {
    alive.current = true;
    void load(false);
    let timer: ReturnType<typeof setInterval> | undefined;
    if (refreshMs) {
      timer = setInterval(() => {
        if (!document.hidden) void load(true);
      }, refreshMs);
    }
    return () => {
      alive.current = false;
      if (timer) clearInterval(timer);
    };
  }, [load, refreshMs]);

  const refresh = useCallback(() => load(true), [load]);
  return { ...state, refresh };
}
