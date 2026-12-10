import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Alert } from "../components/Alert";
import { EyeIcon } from "../components/Icons";
import { useAuth } from "../context/AuthContext";

interface LocationState {
  from?: { pathname?: string };
}

export function Login() {
  const { signIn, user, loading, isPasswordRecovery } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const verified = new URLSearchParams(location.search).get("verified") === "true";

  if (loading) return null;
  if (isPasswordRecovery) return <Navigate to="/forgot-password" replace />;
  if (user) return <Navigate to={state?.from?.pathname ?? "/dashboard"} replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
      navigate(state?.from?.pathname ?? "/dashboard", { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to log in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-[calc(100vh-10rem)] place-items-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-primary">Welcome back</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Log in to Edulink</h1>
          <p className="mt-3 text-slate-600">Continue where you left off.</p>
        </div>
        <form onSubmit={handleSubmit} noValidate className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
          {verified && <div className="mb-5"><Alert type="success">Your email is verified. You can now log in.</Alert></div>}
          {error && <div className="mb-5"><Alert type="error">{error}</Alert></div>}
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">Email address</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              placeholder="you@example.com"
              className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
            />
          </label>
          <label className="mt-5 block">
            <span className="text-sm font-semibold text-slate-700">Password</span>
            <span className="relative mt-2 block">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10"
              />
              <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary">
                <EyeIcon off={showPassword} />
              </button>
            </span>
          </label>
          <div className="mt-3 text-right">
            <Link to="/forgot-password" className="text-sm font-semibold text-primary hover:text-indigo-700">Forgot password?</Link>
          </div>
          <button disabled={submitting} className="mt-6 w-full rounded-xl bg-primary px-5 py-3.5 font-semibold text-white shadow-lg shadow-primary/20 transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? "Logging in..." : "Log in"}
          </button>
          <p className="mt-6 text-center text-sm text-slate-600">
            New to Edulink? <Link to="/signup" className="font-semibold text-primary hover:text-indigo-700">Create an account</Link>
          </p>
        </form>
      </div>
    </main>
  );
}
