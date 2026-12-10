import { Link } from "react-router-dom";

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link to="/" className="inline-flex items-center gap-2.5" aria-label="Edulink home">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-white shadow-lg shadow-primary/20">
        <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
          <path
            d="M4 6.5 12 3l8 3.5-8 3.5-8-3.5Z"
            fill="currentColor"
            opacity=".9"
          />
          <path
            d="M7 9.2v4.1c0 1.8 2.2 3.2 5 3.2s5-1.4 5-3.2V9.2L12 11 7 9.2Z"
            fill="currentColor"
          />
        </svg>
      </span>
      <span className={`text-xl font-bold tracking-tight ${inverted ? "text-white" : "text-ink"}`}>
        Edulink
      </span>
    </Link>
  );
}
