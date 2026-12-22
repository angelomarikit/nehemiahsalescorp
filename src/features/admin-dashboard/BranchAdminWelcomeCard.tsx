function greetingForHour(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function BranchAdminWelcomeCard({
  displayName,
  branchName,
}: {
  displayName: string;
  branchName: string;
}) {
  const greeting = greetingForHour(new Date().getHours());
  const title = `${greeting}, ${displayName}`;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-nehemiah-gold/35 bg-gradient-to-br from-nehemiah-navy via-[#1a2847] to-nehemiah-navy p-6 text-white shadow-lg sm:p-8">
      <div
        className="pointer-events-none absolute -left-8 top-1/2 h-40 w-40 -translate-y-1/2 rounded-full bg-nehemiah-gold/15 blur-3xl"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-4 -top-4 h-28 w-28 rounded-full bg-nehemiah-blue/30 blur-2xl"
        aria-hidden
      />
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-transparent via-nehemiah-gold to-transparent" />
      <p className="relative text-xs font-semibold uppercase tracking-widest text-nehemiah-gold">
        Branch admin workspace
      </p>
      <h2 className="relative mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
      <p className="relative mt-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
        You are managing <span className="font-semibold text-white">{branchName}</span>. Everything
        below — sales, stock, and expenses — is scoped to this branch only.
      </p>
    </section>
  );
}