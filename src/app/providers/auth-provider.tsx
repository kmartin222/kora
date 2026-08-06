import type { Session, User } from "@supabase/supabase-js";
import * as React from "react";
import { fetchMyMemberships, type MembershipWithRelations } from "@/features/users/api/memberships";
import { supabase } from "@/lib/supabase/client";
import type { UserProfile } from "@/types/database";
import type { MembershipStatus, Role } from "@/types/domain";

interface AuthContextValue {
  status: "loading" | "authenticated" | "unauthenticated";
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  /** All of the user's non-deleted memberships (any company, any status). */
  memberships: MembershipWithRelations[];
  /** The membership driving the current session: the first active one, or
   * (so we can explain why access is blocked) the most relevant non-active
   * one if there isn't an active membership yet. */
  membership: MembershipWithRelations | null;
  membershipStatus: MembershipStatus | null;
  role: Role | null;
  companyId: string | null;
  refetchMemberships: () => Promise<void>;
  signOut: () => Promise<void>;
  /**
   * Development-only affordance: lets the login screen preview each role's
   * layout shell before a real Supabase project + seeded users exist. Fully
   * dead-code-eliminated from production builds (guarded by import.meta.env.DEV)
   * — never a real authentication path.
   */
  previewRoleForDev: ((profile: UserProfile | null, membership: MembershipWithRelations | null) => void) | null;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

const STATUS_PRIORITY: Record<MembershipStatus, number> = {
  active: 0,
  pending_approval: 1,
  invited: 2,
  suspended: 3,
  terminated: 4,
  rejected: 5,
};

function pickPrimaryMembership(memberships: MembershipWithRelations[]): MembershipWithRelations | null {
  if (memberships.length === 0) return null;
  return [...memberships].sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status])[0];
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [memberships, setMemberships] = React.useState<MembershipWithRelations[]>([]);
  const [status, setStatus] = React.useState<AuthContextValue["status"]>("loading");
  const [devPreview, setDevPreview] = React.useState<{
    profile: UserProfile;
    membership: MembershipWithRelations;
  } | null>(null);

  const loadProfileAndMemberships = React.useCallback(async (userId: string) => {
    const [{ data: profileData, error: profileError }, membershipData] = await Promise.all([
      supabase.from("user_profiles").select("*").eq("id", userId).single(),
      fetchMyMemberships(userId).catch(() => [] as MembershipWithRelations[]),
    ]);

    setProfile(profileError ? null : profileData);
    setMemberships(membershipData);
  }, []);

  React.useEffect(() => {
    let cancelled = false;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (cancelled) return;
        setSession(data.session);
        setStatus(data.session ? "authenticated" : "unauthenticated");
        if (data.session?.user.id) void loadProfileAndMemberships(data.session.user.id);
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("unauthenticated");
      });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setStatus(nextSession ? "authenticated" : "unauthenticated");
      if (nextSession?.user.id) {
        void loadProfileAndMemberships(nextSession.user.id);
      } else {
        setProfile(null);
        setMemberships([]);
      }
    });

    return () => {
      cancelled = true;
      subscription.subscription.unsubscribe();
    };
  }, [loadProfileAndMemberships]);

  const signOut = React.useCallback(async () => {
    await supabase.auth.signOut();
    setDevPreview(null);
  }, []);

  const refetchMemberships = React.useCallback(async () => {
    if (session?.user.id) await loadProfileAndMemberships(session.user.id);
  }, [session, loadProfileAndMemberships]);

  const effectiveProfile = devPreview?.profile ?? profile;
  const effectiveMemberships = React.useMemo(
    () => (devPreview ? [devPreview.membership] : memberships),
    [devPreview, memberships],
  );
  const effectiveStatus = devPreview ? "authenticated" : status;
  const primaryMembership = pickPrimaryMembership(effectiveMemberships);
  const activeMembership = primaryMembership?.status === "active" ? primaryMembership : null;

  const value = React.useMemo<AuthContextValue>(
    () => ({
      status: effectiveStatus,
      session,
      user: session?.user ?? null,
      profile: effectiveProfile,
      memberships: effectiveMemberships,
      membership: primaryMembership,
      membershipStatus: primaryMembership?.status ?? null,
      role: (activeMembership?.user_roles?.code as Role | undefined) ?? null,
      companyId: activeMembership?.company_id ?? null,
      refetchMemberships,
      signOut,
      previewRoleForDev: import.meta.env.DEV
        ? (p, m) => setDevPreview(p && m ? { profile: p, membership: m } : null)
        : null,
    }),
    [effectiveStatus, session, effectiveProfile, effectiveMemberships, primaryMembership, activeMembership, refetchMemberships, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
