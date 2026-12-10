import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabaseClient, type PortalSupabaseClient } from "../lib/supabase.ts";
import {
  getCurrentAuthBundle,
  isEmailVerified,
  loginStudent,
  loginTeacher,
  requestPasswordReset,
  resendVerificationEmail,
  signIn,
  signOut,
  signUpStudent,
  signUpTeacher,
  updatePassword,
  type SignUpInput,
} from "../services/auth.service.ts";
import { getMyProfile } from "../services/profiles.service.ts";
import type { Profile, UserRole } from "../types/database.types.ts";

export interface AuthContextValue {
  client: PortalSupabaseClient;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: UserRole | null;
  isTeacher: boolean;
  isStudent: boolean;
  isVerified: boolean;
  loading: boolean;
  isPasswordRecovery: boolean;
  signUpStudent: (input: Omit<SignUpInput, "role">) => ReturnType<typeof signUpStudent>;
  signUpTeacher: (input: Omit<SignUpInput, "role">) => ReturnType<typeof signUpTeacher>;
  loginStudent: (email: string, password: string) => ReturnType<typeof loginStudent>;
  loginTeacher: (email: string, password: string) => ReturnType<typeof loginTeacher>;
  signIn: (email: string, password: string, expectedRole?: UserRole) => ReturnType<typeof signIn>;
  signOut: () => Promise<void>;
  resendVerification: (email: string, redirectTo?: string) => Promise<void>;
  requestPasswordReset: (email: string, redirectTo?: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<User>;
  refreshProfile: () => Promise<Profile | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export interface AuthProviderProps {
  children: ReactNode;
  client?: PortalSupabaseClient;
}

export function AuthProvider({ children, client }: AuthProviderProps) {
  const supabase = useMemo(() => client ?? getSupabaseClient(), [client]);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  const hydrateFromSession = useCallback(
    async (nextSession: Session | null) => {
      setSession(nextSession);
      if (!nextSession?.user) {
        setProfile(null);
        return;
      }
      try {
        const nextProfile = await getMyProfile(supabase);
        setProfile(nextProfile);
      } catch {
        setProfile(null);
      }
    },
    [supabase],
  );

  useEffect(() => {
    let active = true;

    getCurrentAuthBundle(supabase)
      .then((bundle) => {
        if (!active) return;
        setSession(bundle.session);
        setProfile(bundle.profile);
      })
      .catch(() => {
        if (!active) return;
        setSession(null);
        setProfile(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setIsPasswordRecovery(event === "PASSWORD_RECOVERY");
      void hydrateFromSession(nextSession).finally(() => {
        if (active) setLoading(false);
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [supabase, hydrateFromSession]);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) {
      setProfile(null);
      return null;
    }
    const nextProfile = await getMyProfile(supabase);
    setProfile(nextProfile);
    return nextProfile;
  }, [supabase, session?.user]);

  const value = useMemo<AuthContextValue>(() => {
    const user = session?.user ?? null;
    const role = profile?.role ?? null;

    return {
      client: supabase,
      session,
      user,
      profile,
      role,
      isTeacher: role === "teacher",
      isStudent: role === "student",
      isVerified: isEmailVerified(user),
      loading,
      isPasswordRecovery,
      signUpStudent: (input) => signUpStudent(supabase, input),
      signUpTeacher: (input) => signUpTeacher(supabase, input),
      loginStudent: async (email, password) => {
        const bundle = await loginStudent(supabase, email, password);
        setSession(bundle.session);
        setProfile(bundle.profile);
        return bundle;
      },
      loginTeacher: async (email, password) => {
        const bundle = await loginTeacher(supabase, email, password);
        setSession(bundle.session);
        setProfile(bundle.profile);
        return bundle;
      },
      signIn: async (email, password, expectedRole) => {
        const bundle = await signIn(supabase, email, password, expectedRole);
        setSession(bundle.session);
        setProfile(bundle.profile);
        return bundle;
      },
      signOut: async () => {
        await signOut(supabase);
        setSession(null);
        setProfile(null);
        setIsPasswordRecovery(false);
      },
      resendVerification: (email, redirectTo) =>
        resendVerificationEmail(supabase, email, redirectTo),
      requestPasswordReset: (email, redirectTo) =>
        requestPasswordReset(supabase, email, redirectTo),
      updatePassword: async (newPassword) => {
        const updatedUser = await updatePassword(supabase, newPassword);
        setIsPasswordRecovery(false);
        return updatedUser;
      },
      refreshProfile,
    };
  }, [supabase, session, profile, loading, isPasswordRecovery, refreshProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
