import type { Session, User } from "@supabase/supabase-js";
import * as React from "react";
import { supabase } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";
import type { Role } from "@/types/domain";

interface AuthContextValue {
  status: "loading" | "authenticated" | "unauthenticated";
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: Role | null;
  companyId: string | null;
  signOut: () => Promise<void>;
  /**
   * Development-only affordance: lets the login screen preview each role's
   * layout shell before a real Supabase project + seeded users exist. Fully
   * dead-code-eliminated from production builds (guarded by import.meta.env.DEV)
   * — never a real authentication path.
   */
  previewRoleForDev: ((profile: Profile | null) => void) | null;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [profile, setProfile] = React.useState<Profile | null>(null);
  const [status, setStatus] = React.useState<AuthContextValue["status"]>("loading");
  const [devPreviewProfile, setDevPreviewProfile] = React.useState<Profile | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    async function loadProfile(userId: string) {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();

      if (cancelled) return;
      if (error) {
        setProfile(null);
      } else {
        setProfile(data);
      }
    }

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        setSession(data.session);
        setStatus(data.session ? "authenticated" : "unauthenticated");
        if (data.session?.user.id) {
          void loadProfile(data.session.user.id);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("unauthenticated");
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setStatus(nextSession ? "authenticated" : "unauthenticated");
      if (nextSession?.user.id) {
        void loadProfile(nextSession.user.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signOut = React.useCallback(async () => {
    await supabase.auth.signOut();
    setDevPreviewProfile(null);
  }, []);

  const effectiveProfile = devPreviewProfile ?? profile;
  const effectiveStatus = devPreviewProfile ? "authenticated" : status;

  const value = React.useMemo<AuthContextValue>(
    () => ({
      status: effectiveStatus,
      session,
      user: session?.user ?? null,
      profile: effectiveProfile,
      role: effectiveProfile?.role ?? null,
      companyId: effectiveProfile?.company_id ?? null,
      signOut,
      previewRoleForDev: import.meta.env.DEV ? setDevPreviewProfile : null,
    }),
    [effectiveStatus, session, effectiveProfile, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
