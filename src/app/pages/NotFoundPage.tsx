import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { defaultRedirectForSession } from "@/lib/auth/permissions";

export function NotFoundPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { session } = useAuth();
  const home = session ? defaultRedirectForSession(session) : "/login";

  return (
    <div className="relative flex min-h-full min-h-screen w-full overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 bg-[url('/brand/login-hero.jpg')] bg-cover bg-[70%_center] bg-no-repeat opacity-40"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-nehemiah-navy via-nehemiah-navy/95 to-black"
        aria-hidden
      />

      <main className="relative z-10 flex w-full flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-lg text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-nehemiah-gold">
            Nehemiah Sales &amp; Services
          </p>
          <p className="mt-6 text-7xl font-semibold tabular-nums tracking-tight text-white sm:text-8xl">
            404
          </p>
          <h1 className="mt-4 text-2xl font-semibold text-white sm:text-3xl">
            This page doesn&apos;t exist
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            The address may be mistyped, outdated, or removed. Check the link or return to a known
            page in the system.
          </p>
          {location.pathname !== "/" ? (
            <p className="mt-4 break-all text-xs text-slate-500">
              <span className="text-slate-400">Requested:</span> {location.pathname}
            </p>
          ) : null}

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              to={home}
              className="inline-flex justify-center rounded-lg bg-nehemiah-gold px-5 py-2.5 text-sm font-semibold text-nehemiah-navy hover:bg-nehemiah-gold-dim"
            >
              {session ? "Go to my dashboard" : "Go to sign in"}
            </Link>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex justify-center rounded-lg border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10"
            >
              Go back
            </button>
          </div>
        </div>
      </main>

      <p className="absolute bottom-4 left-0 right-0 z-10 text-center text-[10px] uppercase tracking-wider text-white/40">
        Error 404 · page not found
      </p>
    </div>
  );
}