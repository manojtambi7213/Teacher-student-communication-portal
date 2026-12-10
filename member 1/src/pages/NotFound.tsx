import { Link } from "react-router-dom";

export function NotFound() {
  return (
    <main className="grid min-h-[calc(100vh-10rem)] place-items-center px-5 py-16">
      <div className="text-center">
        <p className="text-7xl font-extrabold text-primary">404</p>
        <h1 className="mt-4 text-3xl font-extrabold">Page not found</h1>
        <p className="mt-3 text-slate-600">This page may have moved or no longer exists.</p>
        <Link to="/" className="mt-7 inline-flex rounded-xl bg-primary px-6 py-3 font-semibold text-white hover:bg-indigo-600">
          Return home
        </Link>
      </div>
    </main>
  );
}
