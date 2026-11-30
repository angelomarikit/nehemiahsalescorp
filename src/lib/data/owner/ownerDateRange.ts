import type { DashboardDateRange } from "@/types/ownerDashboard";

export type DashboardPeriodPreset =
  | "mtd"
  | "today"
  | "7d"
  | "30d"
  | "this_month"
  | "last_month"
  | "custom";

export const DASHBOARD_PERIOD_STORAGE_KEY = "nehemiah.dashboardPeriod";

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatLabel(start: Date, end: Date, note?: string): string {
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
  const base = `${fmt(start)} – ${fmt(end)}`;
  return note ? `${base} (${note})` : base;
}

export function currentMonthDateRange(): DashboardDateRange {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  return {
    start: toIsoDate(start),
    end: toIsoDate(now),
    label: formatLabel(start, now, "month to date"),
    preset: "mtd",
  };
}

export function resolveDashboardDateRange(
  preset: DashboardPeriodPreset,
  customStart?: string,
  customEnd?: string,
): DashboardDateRange {
  const now = new Date();
  const today = toIsoDate(now);

  if (preset === "today") {
    return { start: today, end: today, label: formatLabel(now, now, "today"), preset };
  }

  if (preset === "7d") {
    const start = new Date(now);
    start.setDate(start.getDate() - 6);
    return {
      start: toIsoDate(start),
      end: today,
      label: formatLabel(start, now, "last 7 days"),
      preset,
    };
  }

  if (preset === "30d") {
    const start = new Date(now);
    start.setDate(start.getDate() - 29);
    return {
      start: toIsoDate(start),
      end: today,
      label: formatLabel(start, now, "last 30 days"),
      preset,
    };
  }

  if (preset === "this_month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return {
      start: toIsoDate(start),
      end: toIsoDate(end),
      label: formatLabel(start, end, "full month"),
      preset,
    };
  }

  if (preset === "last_month") {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const end = new Date(now.getFullYear(), now.getMonth(), 0);
    return {
      start: toIsoDate(start),
      end: toIsoDate(end),
      label: formatLabel(start, end, "previous month"),
      preset,
    };
  }

  if (preset === "custom" && customStart && customEnd) {
    const startIso = customStart <= customEnd ? customStart : customEnd;
    const endIso = customStart <= customEnd ? customEnd : customStart;
    const s = new Date(`${startIso}T12:00:00`);
    const e = new Date(`${endIso}T12:00:00`);
    return {
      start: startIso,
      end: endIso,
      label: formatLabel(s, e, "custom range"),
      preset,
    };
  }

  return { ...currentMonthDateRange(), preset: "mtd" };
}

export function currentMonthLabel(): string {
  return currentMonthDateRange().label;
}

/** Inclusive date range for Supabase filters (timestamptz). */
export function periodBounds(range: DashboardDateRange): {
  startAt: string;
  endAt: string;
  startDate: string;
  endDate: string;
} {
  return {
    startAt: `${range.start}T00:00:00.000Z`,
    endAt: `${range.end}T23:59:59.999Z`,
    startDate: range.start,
    endDate: range.end,
  };
}