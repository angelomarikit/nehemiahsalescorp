/** Routes where Super Admin acts as one operational branch (POS, jobs, branch admin tools). */
export function isOperationalRoute(pathname: string): boolean {
  return (
    pathname.startsWith("/admin") ||
    pathname === "/pos" ||
    pathname === "/jobs"
  );
}

export function isOwnerAnalyticsRoute(pathname: string): boolean {
  return pathname.startsWith("/owner");
}