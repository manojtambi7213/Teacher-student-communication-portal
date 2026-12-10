import { useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { useAuth } from "../context/AuthContext";

export function Dashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const displayName = user?.user_metadata.full_name || user?.email?.split("@")[0] || "Learner";

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Logo />
          <button onClick={handleSignOut} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:border-primary hover:text-primary">
            Log out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="rounded-3xl bg-ink p-8 text-white shadow-soft sm:p-10">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-indigo-300">Protected portal</p>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">Welcome, {displayName}</h1>
          <p className="mt-3 max-w-xl text-slate-300">You are signed in securely. This page is available only to authenticated users.</p>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            ["Messages", "Your latest classroom conversations"],
            ["Assignments", "Upcoming work and due dates"],
            ["Announcements", "Updates from your teachers"],
          ].map(([title, text], index) => (
            <article key={title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-indigo-50 text-sm font-bold text-primary">0{index + 1}</span>
              <h2 className="mt-5 text-xl font-bold">{title}</h2>
              <p className="mt-2 leading-7 text-slate-600">{text}</p>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
