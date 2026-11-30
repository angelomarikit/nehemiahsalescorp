export function OwnerWelcomeBanner({
  greeting,
  subtitle,
}: {
  greeting: string;
  subtitle: string;
}) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-nehemiah-gold/30 bg-nehemiah-navy p-6 text-white shadow-lg sm:p-8">
      <div
        className="pointer-events-none absolute -right-6 top-0 h-32 w-32 rounded-full bg-nehemiah-gold/20 blur-3xl"
        aria-hidden
      />
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-gradient-to-r from-transparent via-nehemiah-gold to-transparent" />
      <h2 className="relative text-2xl font-bold tracking-tight text-white sm:text-3xl">
        {greeting}
      </h2>
      <p className="relative mt-2 max-w-2xl text-sm text-white/70 sm:text-base">{subtitle}</p>
    </section>
  );
}