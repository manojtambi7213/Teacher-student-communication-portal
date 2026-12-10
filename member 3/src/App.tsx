import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Search,
  Send,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import {
  createAnnouncement,
  createAssignment,
  deleteAssignment,
  fetchPortalData,
  gradeSubmission,
  markMessagesRead,
  sendMessage,
  updateAssignment,
} from "./lib/data";
import type { Announcement, Assignment, AssignmentInput, Message, PortalData, Student, Submission } from "./types";

type Page = "Overview" | "Assignments" | "Announcements" | "Submissions" | "Messages" | "Students";
type AssignmentForm = {
  title: string;
  subject: string;
  description: string;
  due_date: string;
  status: "published" | "draft";
};

const emptyData: PortalData = { assignments: [], announcements: [], students: [], submissions: [], messages: [] };
const navigation: { name: Page; icon: typeof LayoutDashboard }[] = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Assignments", icon: BookOpen },
  { name: "Announcements", icon: Bell },
  { name: "Submissions", icon: ClipboardList },
  { name: "Messages", icon: MessageCircle },
  { name: "Students", icon: Users },
];

const dateLabel = (value: string, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en", options ?? { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
const initials = (name: string) => name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
const colors = ["bg-lilac text-purple-700", "bg-mint text-emerald-700", "bg-peach text-orange-700", "bg-sky text-blue-700"];
const avatarColor = (name: string) => colors[(name.charCodeAt(0) || 0) % colors.length];

export default function App() {
  const [session, setSession] = useState<{ user: { id: string; email?: string } } | null>(null);
  const [authLoading, setAuthLoading] = useState(Boolean(supabase));
  const [data, setData] = useState<PortalData>(emptyData);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState<Page>("Overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<"assignment" | "announcement" | "grade" | null>(null);
  const [editing, setEditing] = useState<Assignment | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [grading, setGrading] = useState<Submission | null>(null);

  const refresh = useCallback(async () => {
    if (!supabase || !session) return;
    setLoading(true);
    setError("");
    try {
      setData(await fetchPortalData(supabase, session.user.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load classroom data.");
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data: result, error: sessionError }) => {
      if (sessionError) setError(sessionError.message);
      setSession(result.session as typeof session);
      setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession as typeof session);
      setAuthLoading(false);
      if (!nextSession) setData(emptyData);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) void refresh();
  }, [session, refresh]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = <T extends object>(items: T[], keys: (keyof T)[]) => {
    const query = search.trim().toLowerCase();
    if (!query) return items;
    return items.filter((item) => keys.some((key) => String(item[key] ?? "").toLowerCase().includes(query)));
  };

  const runAction = async (action: () => Promise<void>, success: string) => {
    setError("");
    try {
      await action();
      await refresh();
      setModal(null);
      setEditing(null);
      setGrading(null);
      setNotice(success);
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Please try again.");
      return false;
    }
  };

  if (!supabase) return <SetupScreen />;
  const client = supabase;
  if (authLoading) return <LoadingScreen />;
  if (!session) return <AuthScreen error={error} clearError={() => setError("")} />;

  const teacherName = session.user.email?.split("@")[0]?.replace(/[._-]/g, " ") || "Teacher";
  const unreadMessages = data.messages.filter((message) => message.sender_role === "student" && !message.read_at).length;
  const openSubmissions = data.submissions.filter((submission) => submission.status !== "graded").length;
  const activePage = (nextPage: Page) => {
    setPage(nextPage);
    setSearch("");
    setMobileNav(false);
    setError("");
  };
  const selectConversation = async (studentId: string) => {
    setSelectedStudent(studentId);
    const unreadIds = data.messages
      .filter((message) => message.student_id === studentId && message.sender_role === "student" && !message.read_at)
      .map((message) => message.id);
    if (!unreadIds.length) return;
    try {
      await markMessagesRead(client, session.user.id, studentId, unreadIds);
      await refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not mark messages as read.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8fc] text-ink">
      {mobileNav && <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-slate-950/30 lg:hidden" onClick={() => setMobileNav(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-slate-100 bg-white px-5 pb-5 pt-6 transition-transform lg:translate-x-0 ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center gap-3 px-1">
          <div className="grid h-10 w-10 place-items-center rounded-[14px] bg-indigo text-white shadow-lg shadow-indigo/20"><GraduationCap size={22} strokeWidth={2.2} /></div>
          <div><p className="font-display text-[17px] font-bold leading-tight tracking-tight">classroom<span className="text-indigo">.</span></p><p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[.17em] text-slate-400">Teacher portal</p></div>
          <button className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-slate-50 lg:hidden" aria-label="Close menu" onClick={() => setMobileNav(false)}><X size={18} /></button>
        </div>
        <div className="mt-9 px-2 text-[10px] font-bold uppercase tracking-[.15em] text-slate-400">Workspace</div>
        <nav className="mt-3 space-y-1">
          {navigation.map(({ name, icon: Icon }) => (
            <button key={name} onClick={() => activePage(name)} className={`group flex w-full items-center gap-3 rounded-xl px-3 py-[11px] text-left text-[13px] font-medium transition ${page === name ? "bg-indigo/10 font-semibold text-indigo" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"}`}>
              <Icon size={18} strokeWidth={page === name ? 2.2 : 1.8} /><span>{name}</span>
              {name === "Messages" && unreadMessages > 0 && <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-indigo px-1 text-[10px] font-bold text-white">{unreadMessages}</span>}
              {name === "Submissions" && openSubmissions > 0 && <span className="ml-auto h-2 w-2 rounded-full bg-orange-400" />}
            </button>
          ))}
        </nav>
        <div className="mt-auto">
          <div className="mb-4 rounded-2xl bg-[#f6f5ff] p-4">
            <div className="mb-3 grid h-9 w-9 place-items-center rounded-xl bg-white text-indigo shadow-sm"><Sparkles size={17} /></div>
            <p className="text-[12px] font-semibold text-slate-800">A little classroom magic</p>
            <p className="mt-1 text-[11px] leading-[1.6] text-slate-500">A great day to inspire your students.</p>
          </div>
          <div className="flex items-center gap-3 border-t border-slate-100 px-1 pt-4">
            <Avatar name={teacherName} />
            <div className="min-w-0 flex-1"><p className="truncate text-[12px] font-semibold capitalize text-slate-800">{teacherName}</p><p className="truncate text-[10px] text-slate-400">Teacher account</p></div>
            <button aria-label="Sign out" title="Sign out" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" onClick={() => void client.auth.signOut()}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      <main className="min-h-screen lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-[72px] items-center justify-between border-b border-slate-100 bg-white/90 px-5 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-3">
            <button aria-label="Open menu" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" onClick={() => setMobileNav(true)}><Menu size={20} /></button>
            <div><p className="text-[11px] font-medium text-slate-400">Workspace <span className="px-1 text-slate-300">/</span> <span className="text-slate-500">{page}</span></p><h1 className="mt-0.5 font-display text-[16px] font-bold tracking-tight text-slate-800">{page === "Overview" ? "Teacher dashboard" : page}</h1></div>
          </div>
          <div className="flex items-center gap-3 md:gap-5">
            <label className="hidden h-9 w-[210px] items-center gap-2 rounded-xl border border-slate-200 px-3 text-slate-400 focus-within:border-indigo/40 focus-within:ring-2 focus-within:ring-indigo/10 sm:flex">
              <Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search this page..." className="w-full bg-transparent text-[11px] text-slate-700 outline-none placeholder:text-slate-400" />
              <kbd className="rounded border border-slate-200 px-1 text-[9px] text-slate-400">⌘ K</kbd>
            </label>
            <button aria-label="Announcements" onClick={() => activePage("Announcements")} className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-50"><Bell size={18} />{data.announcements.length > 0 && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-400 ring-2 ring-white" />}</button>
            <div className="hidden h-7 w-px bg-slate-200 sm:block" />
            <div className="hidden text-right sm:block"><p className="text-[11px] font-semibold capitalize text-slate-700">{teacherName}</p><p className="text-[10px] text-slate-400">Educator</p></div>
            <Avatar name={teacherName} small />
          </div>
        </header>
        <div className="mx-auto max-w-[1420px] px-5 py-7 md:px-8 md:py-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div><p className="text-[12px] font-medium text-slate-400">{new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date())}</p><h2 className="mt-1 font-display text-[25px] font-bold tracking-[-.04em] text-slate-800">{page === "Overview" ? <>Good morning, <span className="capitalize">{teacherName.split(" ")[0]}</span> <span className="text-[22px]">☀️</span></> : page}</h2><p className="mt-1 text-[12px] text-slate-400">{page === "Overview" ? "Here’s what’s happening in your classroom today." : pageDescription(page)}</p></div>
            {page === "Assignments" && <button className="primary-button shrink-0" onClick={() => { setEditing(null); setModal("assignment"); }}><Plus size={16} /> <span className="hidden sm:inline">New assignment</span><span className="sm:hidden">Create</span></button>}
            {page === "Announcements" && <button className="primary-button shrink-0" onClick={() => setModal("announcement")}><Plus size={16} /> <span className="hidden sm:inline">New announcement</span><span className="sm:hidden">Create</span></button>}
          </div>

          {error && <div role="alert" className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[12px] text-rose-700"><span>{error}</span><button aria-label="Dismiss error" onClick={() => setError("")}><X size={15} /></button></div>}
          {loading && <div className="mb-4 text-[11px] text-slate-400">Syncing classroom data…</div>}
          {page === "Overview" && <Overview data={data} search={search} onNavigate={activePage} onCreate={() => setModal("assignment")} />}
          {page === "Assignments" && <AssignmentsPage assignments={filtered(data.assignments, ["title", "subject", "status"]) as Assignment[]} onEdit={(assignment) => { setEditing(assignment); setModal("assignment"); }} onDelete={(assignment) => {
            if (window.confirm(`Delete “${assignment.title}”? Related submissions will be removed too.`)) void runAction(() => deleteAssignment(client, session.user.id, assignment.id), "Assignment deleted.");
          }} />}
          {page === "Announcements" && <AnnouncementsPage announcements={filtered(data.announcements, ["title", "body"]) as Announcement[]} />}
          {page === "Submissions" && <SubmissionsPage submissions={filtered(data.submissions, ["status", "grade"]) as Submission[]} students={data.students} assignments={data.assignments} onGrade={(submission) => { setGrading(submission); setModal("grade"); }} />}
          {page === "Students" && <StudentsPage students={filtered(data.students, ["name", "email", "grade"]) as Student[]} submissions={data.submissions} assignments={data.assignments} onMessage={(student) => { setSelectedStudent(student.id); activePage("Messages"); }} />}
          {page === "Messages" && <MessagesPage students={data.students} messages={data.messages} selectedStudent={selectedStudent} onSelect={(studentId) => void selectConversation(studentId)} onSend={(studentId, body) => runAction(() => sendMessage(client, session.user.id, studentId, body), "Message sent.")} />}
          <footer className="mt-9 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-4 text-[10px] text-slate-400"><span>Made for the moments that matter in learning.</span><span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Your classroom data is synced securely</span></footer>
        </div>
      </main>
      {modal === "assignment" && <AssignmentModal initial={editing} onClose={() => { setModal(null); setEditing(null); }} onSave={async (input) => { await runAction(() => editing ? updateAssignment(client, session.user.id, editing.id, input) : createAssignment(client, session.user.id, input), editing ? "Assignment updated." : "Assignment created."); }} />}
      {modal === "announcement" && <AnnouncementModal onClose={() => setModal(null)} onSave={async (title, body) => { await runAction(() => createAnnouncement(client, session.user.id, title, body), "Announcement published."); }} />}
      {modal === "grade" && grading && <GradeModal submission={grading} onClose={() => { setModal(null); setGrading(null); }} onSave={async (grade, feedback) => { await runAction(() => gradeSubmission(client, session.user.id, grading.id, grade, feedback), "Submission graded."); }} />}
      {notice && <div role="status" className="fixed bottom-5 right-5 z-[60] flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-[12px] font-medium text-white shadow-xl"><Check size={16} className="text-emerald-400" />{notice}</div>}
    </div>
  );
}

function pageDescription(page: Page) {
  const descriptions: Record<Page, string> = {
    Overview: "Your classroom at a glance.",
    Assignments: "Create, update, and keep track of class work.",
    Announcements: "Share important updates with your class.",
    Submissions: "Review student work and share feedback.",
    Messages: "Keep the conversation going with your students.",
    Students: "Get to know how each student is doing.",
  };
  return descriptions[page];
}

function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  return <div className={`grid shrink-0 place-items-center rounded-full font-semibold ${avatarColor(name)} ${small ? "h-8 w-8 text-[10px]" : "h-9 w-9 text-[11px]"}`}>{initials(name)}</div>;
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-slate-100 bg-white p-5 shadow-card md:p-6 ${className}`}>{children}</section>;
}

function SectionTitle({ title, action, onAction, icon }: { title: string; action?: string; onAction?: () => void; icon?: ReactNode }) {
  return <div className="mb-5 flex items-center justify-between gap-3"><h3 className="flex items-center gap-2 font-display text-[14px] font-bold tracking-tight text-slate-800">{icon && <span className="text-indigo">{icon}</span>}{title}</h3>{action && <button onClick={onAction} className="flex items-center gap-1 text-[11px] font-semibold text-indigo hover:text-indigo/70">{action}<ArrowRight size={13} /></button>}</div>;
}

function Overview({ data, search, onNavigate, onCreate }: { data: PortalData; search: string; onNavigate: (page: Page) => void; onCreate: () => void }) {
  const query = search.trim().toLowerCase();
  const assignments = data.assignments.filter((item) => !query || `${item.title} ${item.subject}`.toLowerCase().includes(query)).slice(0, 4);
  const recent = data.submissions.filter((item) => !query || `${item.status} ${item.grade}`.toLowerCase().includes(query)).slice(0, 4);
  const pending = data.submissions.filter((item) => item.status !== "graded").length;
  const dueSoon = data.assignments.filter((item) => item.status === "published" && new Date(item.due_date) >= new Date()).length;
  const statCards = [
    { title: "Total students", value: data.students.length, note: "In your classroom", icon: Users, tone: "text-indigo bg-[#f0efff]", trend: "+4.2%", up: true },
    { title: "Active assignments", value: dueSoon, note: "Currently in progress", icon: BookOpen, tone: "text-sky-700 bg-[#eaf6ff]", trend: "This term", up: true },
    { title: "To review", value: pending, note: "Submissions awaiting you", icon: ClipboardList, tone: "text-orange-600 bg-[#fff4e8]", trend: pending ? "Needs attention" : "All caught up", up: false },
    { title: "Messages", value: data.messages.length, note: "Class conversations", icon: MessageCircle, tone: "text-emerald-700 bg-[#e9f9f2]", trend: "View inbox", up: true },
  ];
  return <div className="space-y-5">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {statCards.map(({ title, value, note, icon: Icon, tone, trend, up }) => <Panel key={title} className="relative overflow-hidden !p-5">
        <div className="flex items-start justify-between"><div className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon size={19} /></div><span className={`flex items-center gap-1 rounded-full px-2 py-1 text-[9px] font-semibold ${up ? "bg-emerald-50 text-emerald-600" : "bg-orange-50 text-orange-600"}`}>{up ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}{trend}</span></div>
        <p className="mt-5 font-display text-[28px] font-bold leading-none tracking-[-.04em] text-slate-800">{value}</p><p className="mt-2 text-[12px] font-semibold text-slate-600">{title}</p><p className="mt-1 text-[10px] text-slate-400">{note}</p>
      </Panel>)}
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
      <Panel><SectionTitle title="Assignments" icon={<BookOpen size={16} />} action="View all" onAction={() => onNavigate("Assignments")} />
        {assignments.length ? <div className="space-y-1">{assignments.map((item) => <div key={item.id} className="flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-slate-50">
          <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.status === "draft" ? "bg-slate-100 text-slate-500" : "bg-[#f0efff] text-indigo"}`}><BookOpen size={17} /></div>
          <div className="min-w-0 flex-1"><p className="truncate text-[12px] font-semibold text-slate-700">{item.title}</p><p className="mt-1 text-[10px] text-slate-400">{item.subject} <span className="px-1">·</span> Due {dateLabel(item.due_date, { month: "short", day: "numeric" })}</p></div>
          <span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${item.status === "published" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{item.status}</span><ChevronRight size={15} className="text-slate-300" />
        </div>)}</div> : <EmptyState title="No assignments yet" text="Create your first assignment to get started." action="Create assignment" onAction={onCreate} />}
      </Panel>
      <Panel><SectionTitle title="At a glance" icon={<Sparkles size={16} />} />
        <div className="rounded-xl bg-gradient-to-br from-[#f3f1ff] to-[#f8f6ff] p-4"><div className="flex items-start justify-between"><div><p className="text-[10px] font-medium text-slate-500">Classroom pulse</p><p className="mt-1 text-[19px] font-bold tracking-tight text-slate-800">{pending ? "A few things need you" : "You’re all caught up!"}</p></div><div className="grid h-9 w-9 place-items-center rounded-full bg-white text-indigo"><Sparkles size={16} /></div></div><p className="mt-2 text-[11px] leading-relaxed text-slate-500">{pending ? `${pending} student submission${pending === 1 ? "" : "s"} ${pending === 1 ? "is" : "are"} waiting for feedback.` : "Your class is in good shape. Keep up the wonderful work."}</p><button onClick={() => onNavigate("Submissions")} className="mt-4 flex items-center gap-1 text-[10px] font-bold text-indigo">Review submissions <ArrowRight size={12} /></button></div>
        <div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl border border-slate-100 p-3"><div className="mb-2 flex items-center gap-2 text-slate-400"><CalendarDays size={14} /><span className="text-[10px]">Upcoming work</span></div><p className="text-[18px] font-bold text-slate-700">{dueSoon}</p><p className="mt-0.5 text-[9px] text-slate-400">open assignments</p></div><div className="rounded-xl border border-slate-100 p-3"><div className="mb-2 flex items-center gap-2 text-slate-400"><MessageCircle size={14} /><span className="text-[10px]">Conversations</span></div><p className="text-[18px] font-bold text-slate-700">{data.students.length ? new Set(data.messages.map((item) => item.student_id)).size : 0}</p><p className="mt-0.5 text-[9px] text-slate-400">students messaged</p></div></div>
      </Panel>
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
      <Panel><SectionTitle title="Recent submissions" icon={<ClipboardList size={16} />} action="Review all" onAction={() => onNavigate("Submissions")} />
        {recent.length ? <div className="overflow-x-auto"><table className="data-table min-w-[500px]"><thead><tr><th>Student</th><th>Assignment</th><th>Submitted</th><th>Status</th></tr></thead><tbody>{recent.map((submission) => {
          const student = data.students.find((item) => item.id === submission.student_id);
          const assignment = data.assignments.find((item) => item.id === submission.assignment_id);
          return <tr key={submission.id}><td><div className="flex items-center gap-2.5"><Avatar name={student?.name || "Student"} small /><span className="font-semibold text-slate-700">{student?.name || "Student"}</span></div></td><td>{assignment?.title || "Assignment"}</td><td>{dateLabel(submission.submitted_at, { month: "short", day: "numeric" })}</td><td><StatusPill value={submission.status} /></td></tr>;
        })}</tbody></table></div> : <EmptyState title="No submissions yet" text="Student work will show up here once it’s submitted." />}
      </Panel>
      <Panel><SectionTitle title="Latest announcements" icon={<Bell size={16} />} action="See all" onAction={() => onNavigate("Announcements")} />
        {data.announcements.length ? <div className="space-y-3">{data.announcements.filter((item) => !query || `${item.title} ${item.body}`.toLowerCase().includes(query)).slice(0, 3).map((item) => <article key={item.id} className="rounded-xl border border-slate-100 p-3.5"><div className="flex items-center justify-between gap-3"><h4 className="truncate text-[11px] font-semibold text-slate-700">{item.title}</h4><span className="shrink-0 text-[9px] text-slate-400">{dateLabel(item.created_at, { month: "short", day: "numeric" })}</span></div><p className="mt-1.5 line-clamp-2 text-[10px] leading-relaxed text-slate-400">{item.body}</p></article>)}</div> : <EmptyState title="No announcements" text="Share your first classroom update." action="Write announcement" onAction={() => onNavigate("Announcements")} />}
      </Panel>
    </div>
  </div>;
}

function AssignmentsPage({ assignments, onEdit, onDelete }: { assignments: Assignment[]; onEdit: (assignment: Assignment) => void; onDelete: (assignment: Assignment) => void }) {
  return <Panel className="!p-0"><div className="flex items-center justify-between px-5 pt-5 md:px-6"><SectionTitle title={`${assignments.length} assignments`} /><button className="rounded-lg p-2 text-slate-400 hover:bg-slate-50" aria-label="More assignment actions"><MoreHorizontal size={18} /></button></div>
    {assignments.length ? <div className="overflow-x-auto"><table className="data-table min-w-[700px]"><thead><tr><th>Assignment</th><th>Subject</th><th>Due date</th><th>Status</th><th>Actions</th></tr></thead><tbody>{assignments.map((item) => <tr key={item.id}><td><div className="flex items-center gap-3"><div className="grid h-9 w-9 place-items-center rounded-xl bg-[#f0efff] text-indigo"><BookOpen size={16} /></div><div><p className="font-semibold text-slate-700">{item.title}</p><p className="mt-0.5 max-w-[280px] truncate text-[10px] text-slate-400">{item.description || "No description"}</p></div></div></td><td>{item.subject}</td><td>{dateLabel(item.due_date)}</td><td><StatusPill value={item.status} /></td><td><div className="flex items-center gap-2"><button onClick={() => onEdit(item)} className="rounded-lg px-2.5 py-1.5 text-[10px] font-semibold text-indigo hover:bg-indigo/5">Edit</button><button onClick={() => onDelete(item)} className="rounded-lg px-2.5 py-1.5 text-[10px] font-semibold text-rose-500 hover:bg-rose-50">Delete</button></div></td></tr>)}</tbody></table></div> : <div className="px-5 pb-6"><EmptyState title="Nothing here yet" text="Create an assignment, or try a different search." /></div>}
  </Panel>;
}

function AnnouncementsPage({ announcements }: { announcements: Announcement[] }) {
  return announcements.length ? <div className="grid gap-4 md:grid-cols-2">{announcements.map((item, index) => <Panel key={item.id} className="relative overflow-hidden"><div className={`absolute inset-x-0 top-0 h-1 ${["bg-indigo", "bg-sky-400", "bg-emerald-400"][index % 3]}`} /><div className="flex items-start justify-between gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#f0efff] text-indigo"><Bell size={18} /></div><span className="rounded-full bg-slate-50 px-2.5 py-1 text-[9px] font-medium text-slate-400">{dateLabel(item.created_at)}</span></div><h3 className="mt-4 font-display text-[15px] font-bold text-slate-800">{item.title}</h3><p className="mt-2 whitespace-pre-wrap text-[12px] leading-relaxed text-slate-500">{item.body}</p></Panel>)}</div> : <Panel><EmptyState title="No announcements yet" text="Post an update to keep your class in the loop." /></Panel>;
}

function SubmissionsPage({ submissions, students, assignments, onGrade }: { submissions: Submission[]; students: Student[]; assignments: Assignment[]; onGrade: (submission: Submission) => void }) {
  return <Panel className="!p-0"><div className="flex items-center justify-between px-5 pt-5 md:px-6"><SectionTitle title="Student work" /><span className="text-[10px] text-slate-400">{submissions.filter((item) => item.status !== "graded").length} awaiting review</span></div>
    {submissions.length ? <div className="overflow-x-auto"><table className="data-table min-w-[720px]"><thead><tr><th>Student</th><th>Assignment</th><th>Submitted</th><th>Status</th><th>Grade</th><th>Action</th></tr></thead><tbody>{submissions.map((item) => { const student = students.find((s) => s.id === item.student_id); const assignment = assignments.find((a) => a.id === item.assignment_id); return <tr key={item.id}><td><div className="flex items-center gap-2.5"><Avatar name={student?.name || "Student"} small /><div><p className="font-semibold text-slate-700">{student?.name || "Student"}</p><p className="text-[9px] text-slate-400">{student?.grade || ""}</p></div></div></td><td>{assignment?.title || "Assignment"}</td><td>{dateLabel(item.submitted_at)}</td><td><StatusPill value={item.status} /></td><td className="font-semibold text-slate-600">{item.grade || "—"}</td><td><button onClick={() => onGrade(item)} className="rounded-lg bg-[#f0efff] px-3 py-1.5 text-[10px] font-semibold text-indigo hover:bg-indigo/10">{item.status === "graded" ? "Edit feedback" : "Review"}</button></td></tr>; })}</tbody></table></div> : <div className="px-5 pb-6"><EmptyState title="No student work yet" text="Submissions will appear here when students hand in assignments." /></div>}
  </Panel>;
}

function StudentsPage({ students, submissions, assignments, onMessage }: { students: Student[]; submissions: Submission[]; assignments: Assignment[]; onMessage: (student: Student) => void }) {
  return <Panel className="!p-0"><div className="flex items-center justify-between px-5 pt-5 md:px-6"><SectionTitle title="Your students" /><span className="text-[10px] text-slate-400">{students.length} learners</span></div>
    {students.length ? <div className="overflow-x-auto"><table className="data-table min-w-[680px]"><thead><tr><th>Student</th><th>Grade</th><th>Assignments</th><th>On time</th><th>Contact</th></tr></thead><tbody>{students.map((student) => { const work = submissions.filter((item) => item.student_id === student.id); const onTime = work.filter((item) => item.status !== "late").length; return <tr key={student.id}><td><div className="flex items-center gap-3"><Avatar name={student.name} /><div><p className="font-semibold text-slate-700">{student.name}</p><p className="mt-0.5 text-[10px] text-slate-400">{student.email}</p></div></div></td><td>{student.grade || "—"}</td><td>{work.length} <span className="text-slate-400">/ {assignments.length}</span></td><td><div className="flex items-center gap-2"><div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${work.length ? (onTime / work.length) * 100 : 0}%` }} /></div><span className="text-[10px]">{work.length ? Math.round((onTime / work.length) * 100) : 0}%</span></div></td><td><button onClick={() => onMessage(student)} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px] font-semibold text-indigo hover:bg-indigo/5"><MessageCircle size={13} /> Message</button></td></tr>; })}</tbody></table></div> : <div className="px-5 pb-6"><EmptyState title="No students in your class" text="Student profiles connected to your teacher account will appear here." /></div>}
  </Panel>;
}

function MessagesPage({ students, messages, selectedStudent, onSelect, onSend }: { students: Student[]; messages: Message[]; selectedStudent: string | null; onSelect: (id: string) => void; onSend: (studentId: string, body: string) => Promise<boolean> }) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState("");
  const active = students.find((student) => student.id === selectedStudent) || students[0];
  const visibleStudents = students.filter((student) => student.name.toLowerCase().includes(search.toLowerCase()) || student.email.toLowerCase().includes(search.toLowerCase()));
  const thread = active ? messages.filter((message) => message.student_id === active.id).sort((a, b) => a.created_at.localeCompare(b.created_at)) : [];
  const send = async (event: FormEvent) => {
    event.preventDefault();
    if (!active || !draft.trim() || sending) return;
    setSending(true);
    try {
      if (await onSend(active.id, draft.trim())) setDraft("");
    } finally {
      setSending(false);
    }
  };
  return <Panel className="!overflow-hidden !p-0"><div className="grid min-h-[510px] md:grid-cols-[250px_1fr]">
    <div className="border-b border-slate-100 md:border-b-0 md:border-r"><div className="border-b border-slate-100 p-4"><p className="mb-3 font-display text-[13px] font-bold text-slate-800">Conversations</p><label className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a student" className="w-full bg-transparent text-[10px] outline-none" /></label></div><div className="flex max-h-[220px] overflow-x-auto md:max-h-[440px] md:flex-col md:overflow-y-auto md:overflow-x-hidden">{visibleStudents.map((student) => { const studentMessages = messages.filter((message) => message.student_id === student.id); const last = studentMessages[studentMessages.length - 1]; return <button key={student.id} onClick={() => onSelect(student.id)} className={`flex min-w-[205px] items-center gap-2.5 px-4 py-3 text-left transition md:min-w-0 ${active?.id === student.id ? "bg-[#f6f5ff]" : "hover:bg-slate-50"}`}><Avatar name={student.name} small /><div className="min-w-0 flex-1"><p className="truncate text-[11px] font-semibold text-slate-700">{student.name}</p><p className="truncate text-[9px] text-slate-400">{last?.body || student.email}</p></div>{last?.sender_role === "student" && !last.read_at && <span className="h-2 w-2 shrink-0 rounded-full bg-indigo" />}</button>; })}</div></div>
    <div className="flex min-h-[410px] flex-col">{active ? <><div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4"><Avatar name={active.name} small /><div><p className="text-[12px] font-semibold text-slate-800">{active.name}</p><p className="text-[10px] text-slate-400">{active.email}</p></div><button className="ml-auto rounded-lg p-2 text-slate-300" aria-label="Conversation settings"><MoreHorizontal size={18} /></button></div><div className="flex-1 space-y-4 overflow-y-auto bg-[#fbfbfd] p-5">{thread.length ? thread.map((message) => <div key={message.id} className={`flex ${message.sender_role === "teacher" ? "justify-end" : "justify-start"}`}><div className={`max-w-[78%] rounded-2xl px-4 py-3 ${message.sender_role === "teacher" ? "rounded-br-md bg-indigo text-white" : "rounded-bl-md border border-slate-100 bg-white text-slate-700"}`}><p className="whitespace-pre-wrap text-[11px] leading-relaxed">{message.body}</p><p className={`mt-2 text-right text-[9px] ${message.sender_role === "teacher" ? "text-white/60" : "text-slate-400"}`}>{dateLabel(message.created_at, { hour: "numeric", minute: "2-digit" })}</p></div></div>) : <div className="grid h-full min-h-[220px] place-items-center text-center"><div><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#f0efff] text-indigo"><MessageCircle size={21} /></div><p className="mt-3 text-[12px] font-semibold text-slate-700">Start a conversation</p><p className="mt-1 text-[10px] text-slate-400">Send {active.name.split(" ")[0]} a message to get started.</p></div></div>}</div><form onSubmit={(event) => void send(event)} className="flex items-center gap-2 border-t border-slate-100 p-4"><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={`Message ${active.name.split(" ")[0]}...`} className="h-10 flex-1 rounded-xl bg-slate-50 px-4 text-[11px] outline-none focus:ring-2 focus:ring-indigo/20" /><button disabled={!draft.trim() || sending} className="grid h-10 w-10 place-items-center rounded-xl bg-indigo text-white transition hover:bg-indigo/90 disabled:cursor-not-allowed disabled:opacity-40" aria-label="Send message"><Send size={16} /></button></form></> : <div className="grid flex-1 place-items-center p-8 text-center"><div><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-50 text-slate-400"><Users size={20} /></div><p className="mt-3 text-[12px] font-semibold text-slate-700">No students to message</p><p className="mt-1 text-[10px] text-slate-400">Students in your class will appear here.</p></div></div>}</div>
  </div></Panel>;
}

function StatusPill({ value }: { value: string }) {
  const style = value === "graded" || value === "published" ? "bg-emerald-50 text-emerald-700" : value === "late" ? "bg-rose-50 text-rose-600" : value === "submitted" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500";
  return <span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold capitalize ${style}`}>{value}</span>;
}

function EmptyState({ title, text, action, onAction }: { title: string; text: string; action?: string; onAction?: () => void }) {
  return <div className="grid min-h-[140px] place-items-center py-7 text-center"><div><div className="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-slate-50 text-slate-400"><Sparkles size={17} /></div><p className="mt-3 text-[12px] font-semibold text-slate-700">{title}</p><p className="mt-1 max-w-[260px] text-[10px] leading-relaxed text-slate-400">{text}</p>{action && <button onClick={onAction} className="mt-3 text-[10px] font-semibold text-indigo">{action} <ArrowRight size={11} className="inline" /></button>}</div></div>;
}

function Modal({ title, subtitle, onClose, children, onSubmit, submitLabel }: { title: string; subtitle: string; onClose: () => void; children: ReactNode; onSubmit: (event: FormEvent) => void; submitLabel: string }) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-[2px]" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><form onSubmit={onSubmit} className="max-h-[90vh] w-full max-w-[490px] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl md:p-7"><div className="flex items-start justify-between"><div><h3 className="font-display text-[19px] font-bold tracking-tight text-slate-800">{title}</h3><p className="mt-1 text-[11px] text-slate-400">{subtitle}</p></div><button type="button" aria-label="Close dialog" onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-50"><X size={18} /></button></div><div className="mt-6 space-y-4">{children}</div><div className="mt-7 flex justify-end gap-2"><button type="button" onClick={onClose} className="secondary-button">Cancel</button><button type="submit" className="primary-button">{submitLabel}</button></div></form></div>;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-[10px] font-semibold text-slate-600">{label}</span>{children}</label>;
}

const inputClass = "form-input";
function AssignmentModal({ initial, onClose, onSave }: { initial: Assignment | null; onClose: () => void; onSave: (input: AssignmentInput) => Promise<void> }) {
  const [form, setForm] = useState<AssignmentForm>(() => ({ title: initial?.title || "", subject: initial?.subject || "", description: initial?.description || "", due_date: initial?.due_date || "", status: initial?.status || "published" }));
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => { event.preventDefault(); setSaving(true); try { await onSave(form); } finally { setSaving(false); } };
  return <Modal title={initial ? "Edit assignment" : "Create assignment"} subtitle="Give your students a clear place to start." onClose={onClose} onSubmit={(event) => void submit(event)} submitLabel={saving ? "Saving…" : initial ? "Save changes" : "Create assignment"}>
    <Field label="Assignment title"><input required maxLength={120} className={inputClass} placeholder="e.g. Fractions practice" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
    <div className="grid gap-4 sm:grid-cols-2"><Field label="Subject"><input required maxLength={80} className={inputClass} placeholder="e.g. Mathematics" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></Field>    <Field label="Due date"><input required type="date" className={inputClass} value={form.due_date.slice(0, 10)} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></Field></div>
    <Field label="Instructions"><textarea rows={4} maxLength={3000} className={`${inputClass} resize-y`} placeholder="What should students know before they begin?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
    <Field label="Visibility"><select className={inputClass} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as AssignmentForm["status"] })}><option value="published">Published — visible to students</option><option value="draft">Draft — not visible yet</option></select></Field>
  </Modal>;
}

function AnnouncementModal({ onClose, onSave }: { onClose: () => void; onSave: (title: string, body: string) => Promise<void> }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => { event.preventDefault(); setSaving(true); try { await onSave(title.trim(), body.trim()); } finally { setSaving(false); } };
  return <Modal title="New announcement" subtitle="Share a helpful update with your class." onClose={onClose} onSubmit={(event) => void submit(event)} submitLabel={saving ? "Publishing…" : "Publish announcement"}>
    <Field label="Headline"><input required maxLength={120} className={inputClass} placeholder="What do students need to know?" value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
    <Field label="Message"><textarea required rows={6} maxLength={5000} className={`${inputClass} resize-y`} placeholder="Write your announcement…" value={body} onChange={(e) => setBody(e.target.value)} /></Field>
  </Modal>;
}

function GradeModal({ submission, onClose, onSave }: { submission: Submission; onClose: () => void; onSave: (grade: string, feedback: string) => Promise<void> }) {
  const [grade, setGrade] = useState(submission.grade || "");
  const [feedback, setFeedback] = useState(submission.feedback || "");
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => { event.preventDefault(); setSaving(true); try { await onSave(grade.trim(), feedback.trim()); } finally { setSaving(false); } };
  return <Modal title="Review submission" subtitle={`Submitted ${dateLabel(submission.submitted_at)} · Add a grade and helpful feedback.`} onClose={onClose} onSubmit={(event) => void submit(event)} submitLabel={saving ? "Saving…" : "Save feedback"}>
    <Field label="Grade"><input required maxLength={20} className={inputClass} placeholder="e.g. A, 92%, 18/20" value={grade} onChange={(e) => setGrade(e.target.value)} /></Field>
    <Field label="Feedback"><textarea rows={5} maxLength={2000} className={`${inputClass} resize-y`} placeholder="Share what went well and what to work on next…" value={feedback} onChange={(e) => setFeedback(e.target.value)} /></Field>
  </Modal>;
}

function SetupScreen() {
  return <div className="grid min-h-screen place-items-center bg-[#f7f8fc] p-5"><div className="w-full max-w-[480px] rounded-3xl border border-slate-100 bg-white p-8 shadow-card md:p-10"><div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo text-white"><GraduationCap size={24} /></div><p className="mt-6 text-[10px] font-bold uppercase tracking-[.16em] text-indigo">One quick setup</p><h1 className="mt-2 font-display text-[25px] font-bold tracking-tight text-slate-800">Connect your classroom</h1><p className="mt-2 text-[12px] leading-relaxed text-slate-500">Add your Supabase project credentials to securely store assignments, messages, announcements, and student work.</p><ol className="mt-6 space-y-4 text-[11px] text-slate-600"><li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#f0efff] text-[10px] font-bold text-indigo">1</span><span>Create a <a className="font-semibold text-indigo hover:underline" href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Supabase project</a> and copy its project URL and anon/publishable key.</span></li><li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#f0efff] text-[10px] font-bold text-indigo">2</span><span>Copy <code className="rounded bg-slate-100 px-1 py-0.5">.env.example</code> to <code className="rounded bg-slate-100 px-1 py-0.5">.env</code> and fill in both values.</span></li><li className="flex gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#f0efff] text-[10px] font-bold text-indigo">3</span><span>Run <code className="rounded bg-slate-100 px-1 py-0.5">supabase/schema.sql</code> in the Supabase SQL editor, then restart the app.</span></li></ol><div className="mt-6 rounded-xl border border-amber-100 bg-amber-50 p-3 text-[10px] leading-relaxed text-amber-800">These settings are intentionally not bundled into the app. Never put a Supabase service-role key in frontend code.</div></div></div>;
}

function LoadingScreen() {
  return <div className="grid min-h-screen place-items-center bg-[#f7f8fc]"><div className="flex items-center gap-3 text-[12px] font-medium text-slate-500"><span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo/20 border-t-indigo" />Connecting to your classroom…</div></div>;
}

function AuthScreen({ error, clearError }: { error: string; clearError: () => void }) {
  const [signup, setSignup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setPending(true);
    setMessage("");
    clearError();
    try {
      if (signup) {
        const { data, error: authError } = await supabase.auth.signUp({ email, password });
        if (authError) throw authError;
        if (!data.session) setMessage("Check your email to confirm your account, then come back to sign in.");
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
      }
    } catch (cause) {
      clearError();
      setMessage(cause instanceof Error ? cause.message : "Unable to authenticate. Please try again.");
    } finally {
      setPending(false);
    }
  };
  return <div className="grid min-h-screen place-items-center bg-[#f7f8fc] p-5"><div className="w-full max-w-[420px] rounded-3xl border border-slate-100 bg-white p-8 shadow-card md:p-10">
    <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo text-white"><GraduationCap size={24} /></div><p className="mt-6 text-[10px] font-bold uppercase tracking-[.16em] text-indigo">Teacher portal</p><h1 className="mt-2 font-display text-[25px] font-bold tracking-tight text-slate-800">{signup ? "Create your account" : "Welcome back"}</h1><p className="mt-2 text-[12px] leading-relaxed text-slate-500">{signup ? "Start building a more connected classroom." : "Sign in to pick up where your class left off."}</p>
    <form onSubmit={(event) => void submit(event)} className="mt-7 space-y-4"><Field label="Email address"><input required type="email" autoComplete="email" className={inputClass} placeholder="you@school.edu" value={email} onChange={(e) => setEmail(e.target.value)} /></Field><Field label="Password"><input required type="password" minLength={6} autoComplete={signup ? "new-password" : "current-password"} className={inputClass} placeholder="At least 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-[10px] text-rose-600">{error}</p>}{message && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-[10px] text-emerald-700">{message}</p>}
      <button disabled={pending} className="primary-button !mt-6 w-full justify-center py-3">{pending ? "Please wait…" : signup ? "Create account" : "Sign in"} <ArrowRight size={15} /></button>
    </form><p className="mt-5 text-center text-[11px] text-slate-400">{signup ? "Already have an account?" : "New to Classroom?"} <button onClick={() => { setSignup(!signup); setMessage(""); clearError(); }} className="font-semibold text-indigo">{signup ? "Sign in" : "Create an account"}</button></p>
  </div></div>;
}
