import { useEffect, useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { resolvePostLoginRedirect } from "@/lib/auth/redirect";
import { MSG_SIGNIN_UNAVAILABLE, userFacingError } from "@/lib/copy/userFacing";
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
    <div className="relative flex min-h-full min-h-screen w-full overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 bg-[url('/brand/login-hero.jpg')] bg-cover bg-[center_30%] bg-no-repeat sm:bg-[center_40%]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/90 via-black/55 to-black/25 sm:from-black/85 sm:via-black/45 sm:to-transparent"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-black/40 sm:bg-transparent sm:bg-gradient-to-t sm:from-black/60 sm:via-transparent sm:to-transparent"
        aria-hidden
      />

      <main className="relative z-10 flex w-full flex-1 items-center justify-center p-4 sm:p-6 lg:justify-start lg:pl-[max(1.5rem,6vw)] xl:pl-[max(2rem,10vw)]">
        <div className="w-full max-w-md rounded-2xl border border-nehemiah-gold/25 bg-white/95 p-8 shadow-2xl shadow-black/40 backdrop-blur-sm">
          <p className="text-xs font-medium uppercase tracking-wide text-nehemiah-gold">
            Sign in
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-nehemiah-text">Welcome back</h2>
          <p className="mt-2 text-sm text-nehemiah-text-muted">
            Use the email and password issued by your administrator.
          </p>

          {!isConfigured ? (
            <p className="mt-4 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900" role="status">
              {MSG_SIGNIN_UNAVAILABLE}
            </p>
          ) : null}

          {authError && !formError ? (
            <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
              {userFacingError(authError)}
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

      <p className="absolute bottom-3 left-0 right-0 z-10 text-center text-[10px] font-medium uppercase tracking-wider text-white/50 sm:left-auto sm:right-6 sm:text-right">
        Authorized personnel only
      </p>
    </div>
  );
}