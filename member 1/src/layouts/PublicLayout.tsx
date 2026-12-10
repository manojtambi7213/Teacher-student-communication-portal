import { Link, Outlet, useLocation } from "react-router-dom";
import { Logo } from "../components/Logo";

export function PublicLayout() {
  const location = useLocation();
  const isAuthPage = ["/login", "/signup", "/forgot-password"].includes(location.pathname);

  return (
    <div className="min-h-screen bg-slate-50 text-ink">
      <header className="relative z-20 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
          <Logo />
          <nav className="flex items-center gap-2 sm:gap-5">
            {!isAuthPage && (
              <>
                <Link to="/login" className="hidden px-3 py-2 text-sm font-semibold text-slate-600 hover:text-primary sm:block">
                  Log in
                </Link>
                <Link to="/signup" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-indigo-600">
                  Get started
                </Link>
              </>
            )}
            {isAuthPage && (
              <Link to="/" className="text-sm font-semibold text-slate-600 hover:text-primary">
                Back to home
              </Link>
            )}
          </nav>
        </div>
      </header>
      <Outlet />
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo />
          <p>Built for clearer learning conversations.</p>
        </div>
      </footer>
    </div>
  );
}
