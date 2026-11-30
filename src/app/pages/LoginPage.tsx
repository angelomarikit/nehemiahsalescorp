import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { resolvePostLoginRedirect } from "@/lib/auth/redirect";
import { Phase1Loading } from "@/components/phase1/Phase1States";

export function LoginPage() {
  const {
    isConfigured,
    isLoading,
    session,
    ownerSelectedBranchId,
    signInWithPassword,
    authError,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const returnPath = (location.state as { from?: string } | null)?.from ?? null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && session) {
      navigate(
        resolvePostLoginRedirect(session, returnPath, ownerSelectedBranchId),
        { replace: true },
      );
    }
  }, [isLoading, session, navigate, returnPath, ownerSelectedBranchId]);

  if (!isLoading && session) {
    return (
      <Navigate
        to={resolvePostLoginRedirect(session, returnPath, ownerSelectedBranchId)}
        replace
      />
    );
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    if (!email.trim() || !password) {
      setFormError("Enter your email and password.");
      return;
    }

    setSubmitting(true);
    const result = await signInWithPassword(email, password);
    setSubmitting(false);

    if (result.error) {
      setFormError(result.error);
      return;
    }

    if (result.session) {
      navigate(
        resolvePostLoginRedirect(result.session, returnPath, ownerSelectedBranchId),
        { replace: true },
      );
    }
  }

  if (isLoading && !session) {
    return (
      <Phase1Loading
        variant="fullscreen"
        label="Checking sign-in"
        sublabel="Restoring your session…"
      />
    );
  }

  return (
    <div className="flex min-h-full bg-nehemiah-workspace">
      <aside className="hidden w-[min(420px,38vw)] flex-col justify-between border-r border-nehemiah-gold/20 bg-nehemiah-navy p-10 text-white lg:flex">
        <div>
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-nehemiah-gold text-sm font-bold text-nehemiah-navy">
            NSS
          </div>
          <h1 className="mt-6 text-2xl font-semibold leading-tight">Nehemiah Sales</h1>
          <p className="text-slate-300">&amp; Services Corporation</p>
          <p className="mt-4 text-sm text-slate-400">
            Printing &amp; supplies management for NVSU branches and beyond.
          </p>
        </div>
        <p className="text-xs text-slate-500">Authorized personnel only</p>
      </aside>

      <main className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-nehemiah-border bg-white p-8 shadow-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-nehemiah-gold">
            Sign in
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-nehemiah-text">Welcome back</h2>
          <p className="mt-2 text-sm text-nehemiah-text-muted">
            Use the email and password issued by your administrator.
          </p>

          {!isConfigured ? (
            <p className="mt-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Configure <code className="text-xs">.env.local</code> from{" "}
              <code className="text-xs">.env.example</code> with your Supabase URL and anon
              key before signing in.
            </p>
          ) : (
            <p className="mt-4 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
              Supabase connected —{" "}
              <span className="font-medium">
                {import.meta.env.VITE_SUPABASE_URL
                  ? new URL(import.meta.env.VITE_SUPABASE_URL).host
                  : "project"}
              </span>
              . Run <code className="text-xs">npm run supabase:check</code> to verify.
            </p>
          )}

          {authError && !formError ? (
            <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
              {authError}
            </p>
          ) : null}

          <form className="mt-6 space-y-4" onSubmit={(event) => void onSubmit(event)} noValidate>
            <div>
              <label htmlFor="email" className="text-sm font-medium text-nehemiah-text">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                required
                disabled={!isConfigured || submitting || isLoading}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2 text-sm outline-none ring-nehemiah-blue focus:ring-2 disabled:bg-slate-50"
              />
            </div>

            <div>
              <label htmlFor="password" className="text-sm font-medium text-nehemiah-text">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                disabled={!isConfigured || submitting || isLoading}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2 text-sm outline-none ring-nehemiah-blue focus:ring-2 disabled:bg-slate-50"
              />
            </div>

            {formError ? (
              <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                {formError}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!isConfigured || submitting || isLoading}
              className="w-full rounded-lg bg-nehemiah-blue px-4 py-2.5 text-sm font-semibold text-white hover:bg-nehemiah-blue-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-nehemiah-text-muted">
            Self-registration is disabled. Accounts are created by an administrator.
          </p>
        </div>
      </main>
    </div>
  );
}