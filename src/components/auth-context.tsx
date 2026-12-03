import type { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { supabase } from "@/integrations/supabase/client";
import { resolvePrimaryRole, type AppRole, type UserProfile } from "@/lib/auth-helpers";

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  roles: AppRole[];
  primaryRole: AppRole | null;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function fetchProfileAndRoles(
  userId: string,
  retryIfEmptyRoles = true,
): Promise<{ profile: UserProfile | null; roles: AppRole[] }> {
  const [profileRes, rolesRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, full_name, email, department, created_at")
      .eq("id", userId)
      .maybeSingle(),
    supabase.from("user_roles").select("role").eq("user_id", userId),
  ]);

  let profile = profileRes.error ? null : (profileRes.data ?? null);
  let roles: AppRole[] = rolesRes.error ? [] : (rolesRes.data ?? []).map((entry) => entry.role);

  // Brief retry in case a post-signup trigger is still committing profile/role rows.
  if (retryIfEmptyRoles && (roles.length === 0 || !profile)) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const [retryProfileRes, retryRolesRes] = await Promise.all([
      profile
        ? Promise.resolve(null)
        : supabase
            .from("profiles")
            .select("id, full_name, email, department, created_at")
            .eq("id", userId)
            .maybeSingle(),
      roles.length > 0
        ? Promise.resolve(null)
        : supabase.from("user_roles").select("role").eq("user_id", userId),
    ]);
    if (retryProfileRes && !retryProfileRes.error) {
      profile = retryProfileRes.data ?? null;
    }
    if (retryRolesRes && !retryRolesRes.error) {
      roles = (retryRolesRes.data ?? []).map((entry) => entry.role);
    }
  }

  return { profile, roles };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionResolved, setSessionResolved] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setSessionResolved(true);
    });

    void supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        setSessionResolved(true);
      })
      .catch(() => {
        if (!active) return;
        setSession(null);
        setSessionResolved(true);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;
  const accessToken = session?.access_token ?? null;

  useEffect(() => {
    if (typeof window === "undefined" || !accessToken) return;
    void supabase.realtime.setAuth(accessToken);
  }, [accessToken]);

  useEffect(() => {
    if (!sessionResolved) return;

    if (!userId) {
      setProfile(null);
      setRoles([]);
      setLoadedUserId(null);
      return;
    }

    let cancelled = false;

    void fetchProfileAndRoles(userId, true).then((result) => {
      if (cancelled) return;
      setProfile(result.profile);
      setRoles(result.roles);
      setLoadedUserId(userId);
    });

    const rolesChannel = supabase
      .channel(`auth-user-roles-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "user_roles",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void fetchProfileAndRoles(userId, false).then((result) => {
            if (cancelled) return;
            setProfile(result.profile);
            setRoles(result.roles);
          });
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(rolesChannel);
    };
  }, [sessionResolved, userId]);

  const refreshUserData = useCallback(async () => {
    if (!userId) return;
    const result = await fetchProfileAndRoles(userId, false);
    setProfile(result.profile);
    setRoles(result.roles);
    setLoadedUserId(userId);
  }, [userId]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setRoles([]);
    setLoadedUserId(null);
  }, []);

  const loading = !sessionResolved || (Boolean(userId) && loadedUserId !== userId);
  const primaryRole = useMemo(() => resolvePrimaryRole(roles), [roles]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      roles,
      primaryRole,
      loading,
      signOut,
      refreshUserData,
    }),
    [session, profile, roles, primaryRole, loading, signOut, refreshUserData],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}
