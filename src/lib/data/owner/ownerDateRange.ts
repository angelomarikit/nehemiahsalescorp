export function currentMonthDateRange() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const fmt = (d: Date) =>
    d.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" });
  return {
    start: start.toISOString().slice(0, 10),
    end: now.toISOString().slice(0, 10),
    label: `${fmt(start)} – ${fmt(now)} (month to date)`,
  };
}

export function currentMonthLabel(): string {
  return currentMonthDateRange().label;
}