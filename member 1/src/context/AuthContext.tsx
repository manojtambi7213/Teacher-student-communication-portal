import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: StudentProfileData | null;
  loading: boolean;
  isPasswordRecovery: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
  ) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  updateProfile: (profile: StudentProfileData) => Promise<void>;
}

export interface StudentProfileData {
  name: string;
  applicationNumber: string;
  srnNumber: string;
  school: string;
  program: string;
  semester: string;
  dateOfAdmission: string;
  status: string;
  dateOfBirth: string;
  officialEmail: string;
  mobileNumber: string;
  address: {
    street: string;
    city: string;
    pin: string;
    state: string;
    country: string;
  };
  mentor: {
    name: string;
    mobile: string;
    email: string;
    employeeId: string;
    designation: string;
    department: string;
  };
  faculty: {
    name: string;
    mobile: string;
    email: string;
    employeeId: string;
    designation: string;
    department: string;
  };
  attendance: {
    percentage: number;
    status: string;
  };
  courses: Array<{
    name: string;
    topics: { completed: number; total: number };
    tests: { completed: number; total: number };
    assignments: { completed: number; total: number };
  }>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function getAppOrigin() {
  const configuredUrl = import.meta.env.VITE_APP_URL?.trim();
  return new URL(configuredUrl || window.location.origin).origin;
}

function isStudentProfile(value: unknown): value is StudentProfileData {
  if (!value || typeof value !== "object") return false;

  const profile = value as Record<string, unknown>;
  const address = profile.address;
  if (!address || typeof address !== "object") return false;

  const addressData = address as Record<string, unknown>;
  return (
    typeof profile.name === "string" &&
    typeof profile.applicationNumber === "string" &&
    typeof profile.srnNumber === "string" &&
    typeof profile.school === "string" &&
    typeof profile.program === "string" &&
    typeof profile.semester === "string" &&
    typeof profile.dateOfAdmission === "string" &&
    typeof profile.status === "string" &&
    typeof profile.dateOfBirth === "string" &&
    typeof profile.officialEmail === "string" &&
    typeof profile.mobileNumber === "string" &&
    typeof addressData.street === "string" &&
    typeof addressData.city === "string" &&
    typeof addressData.pin === "string" &&
    typeof addressData.state === "string" &&
    typeof addressData.country === "string"
  );
}

function normalizeStudentProfile(value: unknown): StudentProfileData | null {
  if (!isStudentProfile(value)) return null;

  const profile = value as StudentProfileData;
  const mentor = profile.mentor;
  const faculty = profile.faculty;
  const attendance = profile.attendance;
  const courses = Array.isArray(profile.courses) ? profile.courses : [];

  function metric(value: unknown) {
    return typeof value === "number" && Number.isFinite(value) && value >= 0
      ? value
      : 0;
  }

  function normalizeCourse(course: unknown) {
    const data = course && typeof course === "object"
      ? course as Record<string, unknown>
      : {};
    const topics = data.topics && typeof data.topics === "object"
      ? data.topics as Record<string, unknown>
      : {};
    const tests = data.tests && typeof data.tests === "object"
      ? data.tests as Record<string, unknown>
      : {};
    const assignments = data.assignments && typeof data.assignments === "object"
      ? data.assignments as Record<string, unknown>
      : {};

    return {
      name: typeof data.name === "string" ? data.name : "",
      topics: {
        completed: metric(topics.completed),
        total: metric(topics.total),
      },
      tests: {
        completed: metric(tests.completed),
        total: metric(tests.total),
      },
      assignments: {
        completed: metric(assignments.completed),
        total: metric(assignments.total),
      },
    };
  }

  return {
    ...profile,
    mentor: {
      name: mentor?.name ?? "",
      mobile: mentor?.mobile ?? "",
      email: mentor?.email ?? "",
      employeeId: mentor?.employeeId ?? "",
      designation: mentor?.designation ?? "",
      department: mentor?.department ?? "",
    },
    faculty: {
      name: faculty?.name ?? "",
      mobile: faculty?.mobile ?? "",
      email: faculty?.email ?? "",
      employeeId: faculty?.employeeId ?? "",
      designation: faculty?.designation ?? "",
      department: faculty?.department ?? "",
    },
    attendance: {
      percentage:
        typeof attendance?.percentage === "number" &&
        Number.isFinite(attendance.percentage)
          ? attendance.percentage
          : 0,
      status: attendance?.status ?? "",
    },
    courses: courses.map(normalizeCourse),
  };
}

function normalizedEmail(email: string | undefined) {
  return email?.trim().toLowerCase() ?? "";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
  const profile = useMemo(() => {
    if (!session) return null;

    const accountEmail = normalizedEmail(session.user.email);
    const ownerEmail = normalizedEmail(
      session.user.user_metadata.profile_owner_email,
    );
    const ownerId = session.user.user_metadata.profile_owner_id;
    const savedProfile = session.user.user_metadata.student_profile;

    return accountEmail &&
      ownerEmail === accountEmail &&
      ownerId === session.user.id
      ? normalizeStudentProfile(savedProfile)
      : null;
  }, [session]);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session);
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setIsPasswordRecovery(event === "PASSWORD_RECOVERY");
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      isPasswordRecovery,
      async signIn(email, password) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        setSession(data.session);
      },
      async signUp(email, password, fullName) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${getAppOrigin()}/login?verified=true`,
          },
        });
        if (error) throw error;
      },
      async signOut() {
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      },
      async resetPassword(email) {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${getAppOrigin()}/forgot-password`,
        });
        if (error) throw error;
      },
      async updatePassword(password) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
      },
      async updateProfile(nextProfile) {
        const accountEmail = normalizedEmail(session?.user.email);
        const accountId = session?.user.id;
        if (!accountEmail || !accountId) {
          throw new Error("You must be logged in to save your profile.");
        }

        const { data, error } = await supabase.auth.updateUser({
          data: {
            full_name: nextProfile.name,
            student_profile: nextProfile,
            profile_owner_email: accountEmail,
            profile_owner_id: accountId,
          },
        });
        if (error) throw error;
        setSession((currentSession) =>
          currentSession
            ? { ...currentSession, user: data.user }
            : currentSession,
        );
      },
    }),
    [session, loading, isPasswordRecovery, profile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
