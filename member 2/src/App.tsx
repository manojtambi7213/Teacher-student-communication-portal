import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import {
  Bell, BookOpen, CalendarDays, ChevronRight, FileText, LayoutDashboard,
  LogOut, Menu, MessageCircle, Search, Send, Upload, UserRound, X,
} from 'lucide-react'
import { supabase } from './lib/supabase'

type Tab = 'Dashboard' | 'Announcements' | 'Assignments' | 'Messages' | 'Notifications' | 'Profile'
type Announcement = { id: string; title: string; body: string; created_at: string }
type Assignment = { id: string; title: string; description: string | null; subject: string | null; due_date: string | null }
type Message = { id: string; sender_id: string; recipient_id: string; body: string; created_at: string; is_read: boolean }
type Profile = { id: string; full_name: string | null; email: string | null; role: string | null; student_id: string | null; avatar_url: string | null }

const navItems: { label: Tab; icon: typeof LayoutDashboard }[] = [
  { label: 'Dashboard', icon: LayoutDashboard },
  { label: 'Announcements', icon: Bell },
  { label: 'Assignments', icon: FileText },
  { label: 'Messages', icon: MessageCircle },
  { label: 'Notifications', icon: Bell },
  { label: 'Profile', icon: UserRound },
]

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value))
}

export default function App() {
  const [session, setSession] = useState<Awaited<ReturnType<typeof supabase.auth.getSession>>['data']['session']>(null)
  const [activeTab, setActiveTab] = useState<Tab>('Dashboard')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [announcements, setAnnouncements] = useState<Announcement[]>([])
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [teachers, setTeachers] = useState<Profile[]>([])
  const [selectedTeacher, setSelectedTeacher] = useState('')
  const [messageText, setMessageText] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) {
      setLoading(false)
      return
    }
    let channel: ReturnType<typeof supabase.channel> | undefined
    const load = async () => {
      setLoading(true)
      setError('')
      const userId = session.user.id
      const [profileResult, announcementsResult, assignmentsResult, messagesResult, teachersResult] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase.from('announcements').select('*').order('created_at', { ascending: false }),
        supabase.from('assignments').select('*').order('due_date', { ascending: true }),
        supabase.from('messages').select('*').or(`sender_id.eq.${userId},recipient_id.eq.${userId}`).order('created_at', { ascending: true }),
        supabase.from('profiles').select('*').eq('role', 'teacher'),
      ])
      const failed = [profileResult, announcementsResult, assignmentsResult, messagesResult, teachersResult].find((result) => result.error)
      if (failed?.error) setError(failed.error.message)
      setProfile(profileResult.data as Profile | null)
      setAnnouncements((announcementsResult.data as Announcement[]) ?? [])
      setAssignments((assignmentsResult.data as Assignment[]) ?? [])
      setMessages((messagesResult.data as Message[]) ?? [])
      setTeachers((teachersResult.data as Profile[]) ?? [])
      setSelectedTeacher((teachersResult.data as Profile[] | null)?.[0]?.id ?? '')
      setLoading(false)

      channel = supabase.channel('student-message-updates')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
          const row = payload.new as Message
          if (row.sender_id === userId || row.recipient_id === userId) {
            setMessages((current) => payload.eventType === 'DELETE'
              ? current.filter((item) => item.id !== (payload.old as Message).id)
              : current.some((item) => item.id === row.id)
                ? current.map((item) => item.id === row.id ? row : item)
                : [...current, row])
          }
        })
        .subscribe()
    }
    void load()
    return () => {
      if (channel) void supabase.removeChannel(channel)
    }
  }, [session])

  const unreadCount = useMemo(
    () => messages.filter((message) => message.recipient_id === session?.user.id && !message.is_read).length,
    [messages, session],
  )

  const signIn = async (event: FormEvent) => {
    event.preventDefault()
    setAuthLoading(true)
    setError('')
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword })
    if (signInError) setError(signInError.message)
    setAuthLoading(false)
  }

  const signOut = async () => {
    await supabase.auth.signOut()
    setActiveTab('Dashboard')
  }

  const sendMessage = async (event: FormEvent) => {
    event.preventDefault()
    if (!session || !selectedTeacher || !messageText.trim()) return
    const { error: sendError } = await supabase.from('messages').insert({
      sender_id: session.user.id,
      recipient_id: selectedTeacher,
      body: messageText.trim(),
      is_read: false,
    })
    if (sendError) setError(sendError.message)
    else setMessageText('')
  }

  const markMessagesRead = async () => {
    if (!session) return
    await supabase.from('messages').update({ is_read: true }).eq('recipient_id', session.user.id).eq('is_read', false)
    setMessages((current) => current.map((message) => message.recipient_id === session.user.id ? { ...message, is_read: true } : message))
  }

  const uploadSubmission = async (assignmentId: string, file: File) => {
    if (!session) return
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const path = `${session.user.id}/${assignmentId}/${Date.now()}-${safeName}`
    const { error: uploadError } = await supabase.storage.from('assignment-files').upload(path, file, { upsert: false })
    if (uploadError) {
      setError(uploadError.message)
      return
    }
    const { error: insertError } = await supabase.from('assignment_submissions').insert({
      assignment_id: assignmentId,
      student_id: session.user.id,
      file_path: path,
      file_name: file.name,
    })
    if (insertError) setError(insertError.message)
  }

  if (!session) {
    return (
      <main className="min-h-screen grid lg:grid-cols-[1.05fr_0.95fr] bg-[#f7f9fe]">
        <section className="hidden lg:flex relative overflow-hidden flex-col justify-between p-14 bg-[#3f55d8] text-white">
          <div className="absolute -left-24 -bottom-24 h-72 w-72 rounded-full border-[48px] border-white/10" />
          <div className="flex items-center gap-3 text-xl font-bold"><div className="grid h-11 w-11 place-items-center rounded-xl bg-white text-[#3f55d8]"><BookOpen size={24} /></div>EduConnect</div>
          <div className="relative max-w-lg">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-indigo-200">Student Portal</p>
            <h1 className="text-5xl font-bold leading-[1.08]">Learning becomes easier together.</h1>
            <p className="mt-6 max-w-md text-lg leading-8 text-indigo-100">Stay connected with your teachers, manage assignments, and never miss an update.</p>
          </div>
          <p className="text-sm text-indigo-200">Secure access powered by Supabase</p>
        </section>
        <section className="grid place-items-center px-6 py-12">
          <form onSubmit={signIn} className="w-full max-w-md">
            <div className="mb-9 lg:hidden flex items-center gap-3 text-xl font-bold text-[#3f55d8]"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#3f55d8] text-white"><BookOpen size={21} /></div>EduConnect</div>
            <h2 className="text-3xl font-bold text-slate-900">Welcome back</h2>
            <p className="mt-2 text-slate-500">Sign in to your student account</p>
            {error && <div className="mt-5 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
            <label className="mt-8 block text-sm font-semibold text-slate-700">Email address</label>
            <input type="email" required value={authEmail} onChange={(event) => setAuthEmail(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" placeholder="student@school.edu" />
            <label className="mt-5 block text-sm font-semibold text-slate-700">Password</label>
            <input type="password" required value={authPassword} onChange={(event) => setAuthPassword(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-4 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100" placeholder="Enter your password" />
            <button disabled={authLoading} className="mt-7 h-12 w-full rounded-xl bg-[#3f55d8] text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-[#3448c4] disabled:opacity-60">{authLoading ? 'Signing in...' : 'Sign in'}</button>
          </form>
        </section>
      </main>
    )
  }

  const displayName = profile?.full_name || session.user.email?.split('@')[0] || 'Student'
  const initials = displayName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="min-h-screen bg-[#f6f8fc]">
      <aside className={`${mobileMenu ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col bg-[#202a44] px-4 py-6 text-white transition-transform lg:translate-x-0`}>
        <div className="flex items-center justify-between px-3">
          <div className="flex items-center gap-3 text-lg font-bold"><div className="grid h-9 w-9 place-items-center rounded-lg bg-[#6170e7]"><BookOpen size={20} /></div>EduConnect</div>
          <button onClick={() => setMobileMenu(false)} className="lg:hidden"><X size={20} /></button>
        </div>
        <nav className="mt-10 space-y-1">
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} onClick={() => { setActiveTab(label); setMobileMenu(false); if (label === 'Messages') void markMessagesRead() }} className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${activeTab === label ? 'bg-[#6170e7] text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
              <Icon size={18} /><span>{label}</span>{label === 'Notifications' && unreadCount > 0 && <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs text-white">{unreadCount}</span>}
            </button>
          ))}
        </nav>
        <button onClick={signOut} className="mt-auto flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white"><LogOut size={18} />Sign out</button>
      </aside>

      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex h-[72px] items-center border-b border-slate-200/80 bg-white/95 px-5 backdrop-blur md:px-8">
          <button onClick={() => setMobileMenu(true)} className="mr-4 lg:hidden"><Menu size={22} /></button>
          <div className="relative hidden max-w-sm flex-1 md:block"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} /><input className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm outline-none focus:border-indigo-400" placeholder="Search..." /></div>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={() => setActiveTab('Notifications')} className="relative grid h-10 w-10 place-items-center rounded-full border border-slate-200 text-slate-500"><Bell size={18} />{unreadCount > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />}</button>
            <button onClick={() => setActiveTab('Profile')} className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-full bg-[#e8ebff] text-sm font-bold text-[#4d60d4]">{initials}</div><div className="hidden text-left sm:block"><p className="text-sm font-bold text-slate-800">{displayName}</p><p className="text-xs text-slate-400">Student</p></div></button>
          </div>
        </header>

        <main className="p-5 md:p-8">
          {error && <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</div>}
          {loading ? <div className="grid h-64 place-items-center text-slate-400">Loading your portal...</div> : (
            <>
              {activeTab === 'Dashboard' && (
                <div>
                  <div className="mb-7"><p className="text-sm text-slate-400">Monday, {formatDate(new Date().toISOString())}</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Good morning, {displayName.split(' ')[0]}!</h1></div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard icon={FileText} label="Active assignments" value={assignments.length} color="indigo" />
                    <StatCard icon={Bell} label="Announcements" value={announcements.length} color="amber" />
                    <StatCard icon={MessageCircle} label="Unread messages" value={unreadCount} color="emerald" />
                  </div>
                  <div className="mt-6 grid gap-6 xl:grid-cols-[1.35fr_0.65fr]">
                    <Section title="Recent assignments" action="View all" onAction={() => setActiveTab('Assignments')}>
                      {assignments.slice(0, 4).map((assignment) => <AssignmentRow key={assignment.id} assignment={assignment} />)}
                      {!assignments.length && <EmptyState text="No assignments have been posted." />}
                    </Section>
                    <Section title="Latest announcements" action="View all" onAction={() => setActiveTab('Announcements')}>
                      {announcements.slice(0, 4).map((item) => (
                        <button key={item.id} onClick={() => setActiveTab('Announcements')} className="flex w-full gap-3 border-b border-slate-100 py-4 text-left last:border-0"><div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#6475e8]" /><div><p className="text-sm font-semibold text-slate-800">{item.title}</p><p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{item.body}</p><p className="mt-2 text-xs text-slate-400">{formatDate(item.created_at)}</p></div></button>
                      ))}
                      {!announcements.length && <EmptyState text="No announcements yet." />}
                    </Section>
                  </div>
                </div>
              )}
              {activeTab === 'Announcements' && (
                <div><PageTitle title="Announcements" subtitle="Important updates from your teachers" /><div className="mt-6 grid gap-4">{announcements.map((item) => <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-5"><div className="flex items-start justify-between gap-4"><div><h3 className="font-bold text-slate-900">{item.title}</h3><p className="mt-3 leading-7 text-slate-600">{item.body}</p></div><span className="shrink-0 text-xs text-slate-400">{formatDate(item.created_at)}</span></div></article>)}</div>{!announcements.length && <EmptyState text="No announcements yet." />}</div>
              )}
              {activeTab === 'Assignments' && (
                <div><PageTitle title="Assignments" subtitle="Track and submit your coursework" /><div className="mt-6 grid gap-4">{assignments.map((assignment) => <AssignmentCard key={assignment.id} assignment={assignment} onUpload={uploadSubmission} />)}</div>{!assignments.length && <EmptyState text="No assignments have been posted." />}</div>
              )}
              {activeTab === 'Messages' && (
                <div><PageTitle title="Messages" subtitle="Communicate directly with your teachers" /><div className="mt-6 grid min-h-[520px] overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-[280px_1fr]">
                  <div className="border-b border-slate-200 p-4 lg:border-b-0 lg:border-r"><p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400">Teachers</p>{teachers.map((teacher) => <button key={teacher.id} onClick={() => setSelectedTeacher(teacher.id)} className={`flex w-full items-center gap-3 rounded-lg p-3 text-left ${selectedTeacher === teacher.id ? 'bg-indigo-50' : 'hover:bg-slate-50'}`}><div className="grid h-9 w-9 place-items-center rounded-full bg-[#e8ebff] text-xs font-bold text-indigo-600">{(teacher.full_name || 'T').slice(0, 2).toUpperCase()}</div><div><p className="text-sm font-bold text-slate-800">{teacher.full_name || 'Teacher'}</p><p className="text-xs text-slate-400">Teacher</p></div></button>)}</div>
                  <div className="flex min-h-[420px] flex-col"><div className="flex-1 space-y-3 p-5">{messages.filter((message) => message.sender_id === selectedTeacher || message.recipient_id === selectedTeacher).map((message) => <div key={message.id} className={`flex ${message.sender_id === session.user.id ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm ${message.sender_id === session.user.id ? 'rounded-br-md bg-[#5c6fdc] text-white' : 'rounded-bl-md bg-slate-100 text-slate-700'}`}><p>{message.body}</p><p className={`mt-1 text-[10px] ${message.sender_id === session.user.id ? 'text-indigo-100' : 'text-slate-400'}`}>{new Date(message.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p></div></div>)}</div><form onSubmit={sendMessage} className="flex gap-3 border-t border-slate-200 p-4"><input value={messageText} onChange={(event) => setMessageText(event.target.value)} className="h-11 flex-1 rounded-lg border border-slate-200 px-4 text-sm outline-none focus:border-indigo-400" placeholder="Write a message..." /><button className="grid h-11 w-11 place-items-center rounded-lg bg-[#5c6fdc] text-white"><Send size={18} /></button></form></div>
                </div></div>
              )}
              {activeTab === 'Notifications' && (
                <div><PageTitle title="Notifications" subtitle="Updates and unread messages" /><button onClick={() => void markMessagesRead()} className="mt-5 text-sm font-semibold text-indigo-600">Mark all as read</button><div className="mt-4 grid gap-3">{messages.filter((message) => message.recipient_id === session.user.id).map((message) => <div key={message.id} className={`flex gap-4 rounded-xl border p-4 ${message.is_read ? 'border-slate-200 bg-white' : 'border-indigo-100 bg-indigo-50/60'}`}><div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-indigo-500"><MessageCircle size={18} /></div><div><p className="text-sm font-semibold text-slate-800">New message from a teacher</p><p className="mt-1 text-sm text-slate-500">{message.body}</p><p className="mt-2 text-xs text-slate-400">{formatDate(message.created_at)}</p></div></div>)}</div>{!messages.some((message) => message.recipient_id === session.user.id) && <EmptyState text="You're all caught up." />}</div>
              )}
              {activeTab === 'Profile' && <ProfilePage profile={profile} email={session.user.email} name={displayName} studentId={profile?.student_id} />}
            </>
          )}
        </main>
      </div>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color }: { icon: typeof FileText; label: string; value: number; color: 'indigo' | 'amber' | 'emerald' }) {
  const colors = { indigo: 'bg-indigo-50 text-indigo-600', amber: 'bg-amber-50 text-amber-600', emerald: 'bg-emerald-50 text-emerald-600' }
  return <div className="rounded-xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><div className={`grid h-11 w-11 place-items-center rounded-lg ${colors[color]}`}><Icon size={21} /></div><ChevronRight className="text-slate-300" size={18} /></div><p className="mt-5 text-2xl font-bold text-slate-900">{value}</p><p className="mt-1 text-sm text-slate-500">{label}</p></div>
}

function Section({ title, action, onAction, children }: { title: string; action: string; onAction: () => void; children: ReactNode }) {
  return <section className="overflow-hidden rounded-xl border border-slate-200 bg-white"><div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">{title}</h2><button onClick={onAction} className="text-xs font-bold text-indigo-600">{action}</button></div><div className="px-5">{children}</div></section>
}

function PageTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return <div><h1 className="text-2xl font-bold text-slate-900">{title}</h1><p className="mt-1 text-sm text-slate-500">{subtitle}</p></div>
}

function EmptyState({ text }: { text: string }) {
  return <div className="grid min-h-36 place-items-center text-sm text-slate-400">{text}</div>
}

function AssignmentRow({ assignment }: { assignment: Assignment }) {
  return <div className="flex items-center gap-4 border-b border-slate-100 py-4 last:border-0"><div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-500"><CalendarDays size={18} /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-bold text-slate-800">{assignment.title}</p><p className="mt-1 text-xs text-slate-400">{assignment.subject || 'General'} • Due {assignment.due_date ? formatDate(assignment.due_date) : 'TBD'}</p></div></div>
}

function AssignmentCard({ assignment, onUpload }: { assignment: Assignment; onUpload: (assignmentId: string, file: File) => Promise<void> }) {
  const [uploading, setUploading] = useState(false)
  const [uploaded, setUploaded] = useState(false)
  const handleUpload = async (file?: File) => {
    if (!file) return
    setUploading(true)
    await onUpload(assignment.id, file)
    setUploading(false)
    setUploaded(true)
  }
  return <article className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-500"><FileText size={22} /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="font-bold text-slate-900">{assignment.title}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase text-slate-500">{assignment.subject || 'General'}</span></div><p className="mt-2 text-sm text-slate-500">{assignment.description || 'No additional instructions.'}</p><p className="mt-2 text-xs text-slate-400">Due {assignment.due_date ? formatDate(assignment.due_date) : 'TBD'}</p></div><label className={`flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-bold ${uploaded ? 'bg-emerald-50 text-emerald-600' : 'bg-[#eef1ff] text-[#5263cf]'}`}>{uploaded ? 'Submitted' : uploading ? 'Uploading...' : <><Upload size={16} /> Upload file</>}<input type="file" className="hidden" disabled={uploading} onChange={(event) => void handleUpload(event.target.files?.[0])} /></label></article>
}

function ProfilePage({ profile, email, name, studentId }: { profile: Profile | null; email?: string; name: string; studentId?: string | null }) {
  return <div><PageTitle title="Profile" subtitle="Your personal student information" /><div className="mt-6 max-w-3xl rounded-xl border border-slate-200 bg-white p-6"><div className="flex items-center gap-5 border-b border-slate-100 pb-6"><div className="grid h-20 w-20 place-items-center rounded-full bg-[#e8ebff] text-2xl font-bold text-[#4d60d4]">{name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</div><div><h2 className="text-xl font-bold text-slate-900">{name}</h2><p className="mt-1 text-sm text-slate-500">Student</p></div></div><div className="grid gap-6 pt-6 sm:grid-cols-2"><ProfileField label="Full name" value={profile?.full_name || name} /><ProfileField label="Email" value={profile?.email || email || '-'} /><ProfileField label="Student ID" value={studentId || '-'} /><ProfileField label="Role" value={profile?.role || 'Student'} /></div></div></div>
}

function ProfileField({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">{value}</p></div>
}
