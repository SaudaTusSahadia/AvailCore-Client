"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DB_KEY, getDb, loadDb, reloadDbFromStorage, subscribeDb } from "@/lib/db";
import type { DbState } from "@/types";

type DataContextValue = {
  db: DbState | null;
  ready: boolean;
  error: string | null;
  retry: () => void;
};

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DbState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hydrate = useCallback(() => {
    try {
      setDb(loadDb());
      setError(null);
    } catch {
      setError("We could not load your workspace data. Please try again.");
    }
  }, []);

  useEffect(() => {
    hydrate();
    const unsubscribe = subscribeDb(() => {
      try {
        setDb(getDb());
      } catch {
        setError("We could not refresh your workspace data.");
      }
    });
    // Keep tabs in sync: a sign-up, booking or refund in another tab updates this one too.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== DB_KEY && event.key !== null) return;
      try {
        setDb(reloadDbFromStorage());
        setError(null);
      } catch {
        setError("We could not refresh your workspace data.");
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener("storage", onStorage);
    };
  }, [hydrate]);

  const value = useMemo<DataContextValue>(
    () => ({ db, ready: db !== null, error, retry: hydrate }),
    [db, error, hydrate],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) throw new Error("useData must be used inside DataProvider");
  return context;
}
