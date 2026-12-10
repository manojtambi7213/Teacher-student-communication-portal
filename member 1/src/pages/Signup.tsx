import { useState, type FormEvent } from "react";
import { Link, Navigate } from "react-router-dom";
import { Alert } from "../components/Alert";
import { EyeIcon } from "../components/Icons";
import { useAuth } from "../context/AuthContext";

export function Signup() {
  const { signUp, user, loading } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (loading) return null;
  if (user) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (fullName.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!acceptedTerms) {
      setError("Please accept the terms to continue.");
      return;
    }
    setSubmitting(true);
    try {
      await signUp(email.trim(), password, fullName.trim());
      setSuccess(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to create your account.");
    } finally {
      setSubmitting(false);
    }
  }

  if (success) {
    return (
      <main className="grid min-h-[calc(100vh-10rem)] place-items-center px-5 py-12">
        <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-soft">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-8 w-8">
              <path d="m5 12 4 4L19 6" />
            </svg>
          </div>
          <h1 className="mt-6 text-3xl font-extrabold">Check your inbox</h1>
          <p className="mt-3 leading-7 text-slate-600">
            We sent a verification link to <strong className="text-ink">{email}</strong>.
            Verify your email to finish setting up your account.
          </p>
          <Link to="/login" className="mt-7 inline-flex rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-indigo-600">
            Go to login
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="grid min-h-[calc(100vh-10rem)] place-items-center px-5 py-12">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-primary">Join Edulink</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">Create your account</h1>
          <p className="mt-3 text-slate-600">Start communicating with your classroom.</p>
        </div>
        <form onSubmit={handleSubmit} noValidate className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
          {error && <div className="mb-5"><Alert type="error">{error}</Alert></div>}
          <label className="block">
            <span className="text-sm font-semibold text-slate-700">Full name</span>
            <input type="text" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" placeholder="Enter your full name" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
          </label>
          <label className="mt-5 block">
            <span className="text-sm font-semibold text-slate-700">Email address</span>
            <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
          </label>
          <label className="mt-5 block">
            <span className="text-sm font-semibold text-slate-700">Password</span>
            <span className="relative mt-2 block">
              <input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" placeholder="At least 8 characters" className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
              <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary">
                <EyeIcon off={showPassword} />
              </button>
            </span>
          </label>
          <label className="mt-5 block">
            <span className="text-sm font-semibold text-slate-700">Confirm password</span>
            <input type={showPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" placeholder="Re-enter your password" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
          </label>
          <label className="mt-5 flex items-start gap-3 text-sm text-slate-600">
            <input type="checkbox" checked={acceptedTerms} onChange={(event) => setAcceptedTerms(event.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary" />
            <span>I agree to the terms and understand that my account will require email verification.</span>
          </label>
          <button disabled={submitting} className="mt-6 w-full rounded-xl bg-primary px-5 py-3.5 font-semibold text-white shadow-lg shadow-primary/20 transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-60">
            {submitting ? "Creating account..." : "Create account"}
          </button>
          <p className="mt-6 text-center text-sm text-slate-600">
            Already have an account? <Link to="/login" className="font-semibold text-primary hover:text-indigo-700">Log in</Link>
          </p>
        </form>
      </div>
    </main>
  );
}
