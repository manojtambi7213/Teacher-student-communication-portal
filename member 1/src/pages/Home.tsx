import { Link } from "react-router-dom";
import { ArrowIcon, CheckIcon } from "../components/Icons";
import { studentData } from "../data/studentData";

const features = [
  {
    title: "One clear conversation space",
    text: "Keep questions, feedback, and announcements organized in one calm place.",
    color: "bg-indigo-100 text-primary",
  },
  {
    title: "Built for every classroom",
    text: "A simple experience for teachers and students on desktop, tablet, or phone.",
    color: "bg-emerald-100 text-emerald-700",
  },
  {
    title: "Secure by design",
    text: "Supabase authentication keeps account access protected and dependable.",
    color: "bg-amber-100 text-amber-700",
  },
];

export function Home() {
  const { attendance, courses } = studentData;
  const overviewItems = [
    ["Demo Mentor", "Example mentor profile", "Mentor"],
    ["Demo Student", "Example student profile", "Student"],
    ["Demo School", "Example school profile", "Profile"],
  ];

  return (
    <main>
      <section className="relative overflow-hidden bg-white">
        <div className="absolute -left-24 top-16 h-72 w-72 rounded-full bg-secondary blur-3xl" />
        <div className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-mint blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 sm:px-8 lg:grid-cols-[1.05fr_.95fr] lg:py-28">
          <div>
            <div className="mb-6 inline-flex items-center rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Better classroom connection
            </div>
            <h1 className="max-w-3xl text-5xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">
              Learning flows better when everyone stays{" "}
              <span className="text-primary">connected.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Edulink gives teachers and students a focused place to communicate,
              share updates, and keep every learning conversation moving.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/signup" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 font-semibold text-white shadow-xl shadow-primary/20 transition hover:-translate-y-0.5 hover:bg-indigo-600">
                Create free account <ArrowIcon />
              </Link>
              <Link to="/login" className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 font-semibold text-ink transition hover:border-primary hover:text-primary">
                Log in
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-slate-600">
              {["No credit card", "Email verification", "Secure access"].map((item) => (
                <span key={item} className="inline-flex items-center gap-2">
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-100 text-emerald-700"><CheckIcon /></span>
                  {item}
                </span>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute inset-8 rounded-[3rem] bg-primary/15 blur-3xl" />
            <div className="relative rounded-[2rem] border border-white/80 bg-white/80 p-5 shadow-soft backdrop-blur sm:p-7">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Today</p>
                  <h2 className="mt-1 text-xl font-bold">Classroom overview</h2>
                </div>
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-primary to-indigo-400" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-indigo-50 p-4">
                  <p className="text-sm text-slate-500">Academic courses</p>
                  <p className="mt-2 text-3xl font-bold text-primary">{courses.length}</p>
                </div>
                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="text-sm text-slate-500">Attendance</p>
                  <p className="mt-2 text-3xl font-bold text-emerald-700">{attendance.percentage}%</p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                {overviewItems.map(([name, text, tag], index) => (
                  <div key={name} className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl font-bold ${index === 0 ? "bg-indigo-100 text-primary" : "bg-slate-100 text-slate-600"}`}>
                      {name.charAt(0)}
                    </span>
                    <div
                      className="min-w-0 flex-1 select-none blur-sm"
                      aria-label="Demo profile details are blurred"
                    >
                      <p className="text-sm font-bold">{name}</p>
                      <p className="truncate text-xs text-slate-500">{text}</p>
                    </div>
                    <span className="text-xs text-slate-400">{tag}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-slate-50 px-5 py-20 sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-primary">Made for the classroom</p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Less friction. More learning.</h2>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {features.map((feature, index) => (
              <article key={feature.title} className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
                <div className={`grid h-12 w-12 place-items-center rounded-2xl text-lg font-bold ${feature.color}`}>
                  0{index + 1}
                </div>
                <h3 className="mt-6 text-xl font-bold">{feature.title}</h3>
                <p className="mt-3 leading-7 text-slate-600">{feature.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-ink px-5 py-16 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-3xl font-extrabold text-white">Ready to connect your classroom?</h2>
            <p className="mt-2 text-slate-300">Create an account in under a minute.</p>
          </div>
          <Link to="/signup" className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 font-semibold text-ink transition hover:-translate-y-0.5">
            Get started <ArrowIcon />
          </Link>
        </div>
      </section>
    </main>
  );
}
