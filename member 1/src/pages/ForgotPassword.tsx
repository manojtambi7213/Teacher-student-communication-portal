import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert } from "../components/Alert";
import { EyeIcon } from "../components/Icons";
import { useAuth } from "../context/AuthContext";

export function ForgotPassword() {
  const { resetPassword, updatePassword, signOut, isPasswordRecovery } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleRequest(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setSubmitting(true);
    try {
      await resetPassword(email.trim());
      setSent(true);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to send reset email.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdate(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      await updatePassword(password);
      await signOut();
      navigate("/login", { replace: true });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to update your password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="grid min-h-[calc(100vh-10rem)] place-items-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-primary">
            {isPasswordRecovery ? "Reset your password" : "Password help"}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight">
            {isPasswordRecovery ? "Choose a new password" : "Forgot your password?"}
          </h1>
          <p className="mt-3 text-slate-600">
            {isPasswordRecovery
              ? "Enter a strong new password for your account."
              : "We'll email you a secure reset link."}
          </p>
        </div>
        <form onSubmit={isPasswordRecovery ? handleUpdate : handleRequest} noValidate className="rounded-3xl border border-slate-200 bg-white p-6 shadow-soft sm:p-8">
          {error && <div className="mb-5"><Alert type="error">{error}</Alert></div>}
          {sent && !isPasswordRecovery && (
            <div className="mb-5"><Alert type="success">Reset link sent. Check your inbox and follow the link to choose a new password.</Alert></div>
          )}
          {isPasswordRecovery ? (
            <>
              <label className="block">
                <span className="text-sm font-semibold text-slate-700">New password</span>
                <span className="relative mt-2 block">
                  <input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" placeholder="At least 8 characters" className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary">
                    <EyeIcon off={showPassword} />
                  </button>
                </span>
              </label>
              <label className="mt-5 block">
                <span className="text-sm font-semibold text-slate-700">Confirm new password</span>
                <input type={showPassword ? "text" : "password"} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" placeholder="Re-enter your password" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
              </label>
              <button disabled={submitting} className="mt-6 w-full rounded-xl bg-primary px-5 py-3.5 font-semibold text-white shadow-lg shadow-primary/20 transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-60">
                {submitting ? "Updating..." : "Update password"}
              </button>
            </>
          ) : (
            <>
              <label className="block">
                <span className="text-sm font-semibold text-slate-700">Email address</span>
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
              </label>
              <button disabled={submitting} className="mt-6 w-full rounded-xl bg-primary px-5 py-3.5 font-semibold text-white shadow-lg shadow-primary/20 transition hover:bg-indigo-600 disabled:cursor-not-allowed disabled:opacity-60">
                {submitting ? "Sending..." : "Send reset link"}
              </button>
            </>
          )}
          <p className="mt-6 text-center text-sm text-slate-600">
            Remember your password? <Link to="/login" className="font-semibold text-primary hover:text-indigo-700">Back to login</Link>
          </p>
        </form>
      </div>
    </main>
  );
}
