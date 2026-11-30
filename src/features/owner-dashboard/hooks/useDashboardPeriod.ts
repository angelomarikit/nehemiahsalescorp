import { useCallback, useEffect, useState } from "react";
import type { DashboardDateRange } from "@/types/ownerDashboard";
import {
  currentMonthDateRange,
  DASHBOARD_PERIOD_STORAGE_KEY,
  resolveDashboardDateRange,
  type DashboardPeriodPreset,
} from "@/lib/data/owner/ownerDateRange";

type StoredPeriod = {
  preset: DashboardPeriodPreset;
  start?: string;
  end?: string;
};

function loadStoredPeriod(): DashboardDateRange {
  if (typeof window === "undefined") return currentMonthDateRange();
  try {
    const raw = sessionStorage.getItem(DASHBOARD_PERIOD_STORAGE_KEY);
    if (!raw) return currentMonthDateRange();
    const parsed = JSON.parse(raw) as StoredPeriod;
    return resolveDashboardDateRange(parsed.preset, parsed.start, parsed.end);
  } catch {
    return currentMonthDateRange();
  }
}

export function useDashboardPeriod(): [DashboardDateRange, (next: DashboardDateRange) => void] {
  const [period, setPeriodState] = useState<DashboardDateRange>(() => loadStoredPeriod());

  const setPeriod = useCallback((next: DashboardDateRange) => {
    setPeriodState(next);
    try {
      const stored: StoredPeriod = {
        preset: (next.preset ?? "mtd") as DashboardPeriodPreset,
        start: next.start,
        end: next.end,
      };
      sessionStorage.setItem(DASHBOARD_PERIOD_STORAGE_KEY, JSON.stringify(stored));
    } catch {
      /* ignore quota / private mode */
    }
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === DASHBOARD_PERIOD_STORAGE_KEY) {
        setPeriodState(loadStoredPeriod());
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  return [period, setPeriod];
}