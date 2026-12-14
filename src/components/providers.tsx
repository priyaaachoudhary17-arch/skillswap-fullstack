"use client";

import { createContext, useContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { DemoContext } from "@/types/domain";

type DemoValue = {
  context: DemoContext | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  selectMember: (memberId: string) => Promise<void>;
  resetDemo: () => Promise<void>;
};
const DemoContextReact = createContext<DemoValue | null>(null);

function DemoProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [context, setContext] = useState<DemoContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(false);

  const loadContext = useCallback(async () => {
    const data = await api<DemoContext>("/demo/context");
    setContext(data);
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      try {
        const bootstrap = await api<DemoContext>("/demo/bootstrap", { method: "POST", body: "{}" });
        setContext(bootstrap);
      } catch (e) {
        setError(e instanceof Error ? e.message : "The local demo could not be started.");
      } finally { setLoading(false); }
    })();
  }, []);

  const value = useMemo<DemoValue>(() => ({
    context, loading, error,
    refresh: async () => { await loadContext(); },
    selectMember: async (memberId) => {
      await api("/demo/active-member", { method: "PATCH", body: JSON.stringify({ memberId }) });
      await loadContext();
      await queryClient.invalidateQueries();
    },
    resetDemo: async () => {
      const next = await api<DemoContext>("/demo/reset", { method: "POST", body: "{}" });
      setContext(next);
      queryClient.clear();
    },
  }), [context, loading, error, queryClient, loadContext]);

  return <DemoContextReact.Provider value={value}>{children}</DemoContextReact.Provider>;
}

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 10_000, retry: 1, refetchOnWindowFocus: false }, mutations: { retry: false } } }));
  return <QueryClientProvider client={queryClient}><DemoProvider>{children}</DemoProvider></QueryClientProvider>;
}
export function useDemo() {
  const value = useContext(DemoContextReact);
  if (!value) throw new Error("useDemo must be used inside Providers");
  return value;
}
