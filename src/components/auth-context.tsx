import type { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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

  const shouldRetry =
    Boolean(profileRes.error || rolesRes.error) ||
    (retryIfEmptyRoles && (roles.length === 0 || !profile));

  // Brief retry for post-signup triggers or transient hiccups during refresh.
  if (shouldRetry) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const [retryProfileRes, retryRolesRes] = await Promise.all([
      profile && !profileRes.error
        ? Promise.resolve(null)
        : supabase
            .from("profiles")
            .select("id, full_name, email, department, created_at")
            .eq("id", userId)
            .maybeSingle(),
      roles.length > 0 && !rolesRes.error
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
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);

  const initialRestoredRef = useRef(false);
  const loadSeqRef = useRef(0);
  const loadedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    loadedUserIdRef.current = loadedUserId;
  }, [loadedUserId]);

  useEffect(() => {
    let active = true;

    async function syncSessionAndUserData(nextSession: Session | null, retryIfEmptyRoles: boolean) {
      const seq = ++loadSeqRef.current;
      setSession(nextSession);

      if (!nextSession?.user) {
        if (!active || seq !== loadSeqRef.current) return;
        setProfile(null);
        setRoles([]);
        setLoadedUserId(null);
        loadedUserIdRef.current = null;
        return;
      }

      if (typeof window !== "undefined" && nextSession.access_token) {
        void supabase.realtime.setAuth(nextSession.access_token);
      }

      try {
        const result = await fetchProfileAndRoles(nextSession.user.id, retryIfEmptyRoles);
        if (!active || seq !== loadSeqRef.current) return;
        setProfile(result.profile);
        setRoles(result.roles);
        setLoadedUserId(nextSession.user.id);
        loadedUserIdRef.current = nextSession.user.id;
      } catch {
        if (!active || seq !== loadSeqRef.current) return;
        setProfile(null);
        setRoles([]);
        setLoadedUserId(nextSession.user.id);
        loadedUserIdRef.current = nextSession.user.id;
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;

      // Ignore INITIAL_SESSION before restoreAuth() completes so session + profile + roles
      // resolve in a single deterministic sequence without premature redirects.
      if (!initialRestoredRef.current && event === "INITIAL_SESSION") {
        return;
      }

      if (event === "SIGNED_OUT" || !nextSession?.user) {
        loadSeqRef.current += 1;
        initialRestoredRef.current = true;
        setSession(null);
        setProfile(null);
        setRoles([]);
        setLoadedUserId(null);
        loadedUserIdRef.current = null;
        setLoading(false);
        return;
      }

      if (event === "TOKEN_REFRESHED" && loadedUserIdRef.current === nextSession.user.id) {
        setSession(nextSession);
        if (typeof window !== "undefined" && nextSession.access_token) {
          void supabase.realtime.setAuth(nextSession.access_token);
        }
        return;
      }

      const isSameLoadedUser = loadedUserIdRef.current === nextSession.user.id;
      if (!isSameLoadedUser) {
        setLoading(true);
      }

      void syncSessionAndUserData(nextSession, event === "SIGNED_IN").finally(() => {
        if (!active) return;
        initialRestoredRef.current = true;
        setLoading(false);
      });
    });

    async function restoreAuth() {
      setLoading(true);
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!active) return;
        if (error) {
          await syncSessionAndUserData(null, false);
        } else {
          await syncSessionAndUserData(data.session ?? null, true);
        }
      } catch {
        if (!active) return;
        await syncSessionAndUserData(null, false);
      } finally {
        if (active) {
          initialRestoredRef.current = true;
          setLoading(false);
        }
      }
    }

    void restoreAuth();

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id ?? null;

  useEffect(() => {
    if (loading || !userId) return;

    let cancelled = false;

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
          void fetchProfileAndRoles(userId, false)
            .then((result) => {
              if (cancelled) return;
              setProfile(result.profile);
              setRoles(result.roles);
            })
            .catch(() => {
              // Keep current profile and roles if background refresh fails.
            });
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(rolesChannel);
    };
  }, [loading, userId]);

  const refreshUserData = useCallback(async () => {
    const activeUserId =
      userId ?? (await supabase.auth.getSession()).data.session?.user?.id ?? null;
    if (!activeUserId) return;
    const result = await fetchProfileAndRoles(activeUserId, false);
    setProfile(result.profile);
    setRoles(result.roles);
    setLoadedUserId(activeUserId);
    loadedUserIdRef.current = activeUserId;
  }, [userId]);

  const signOut = useCallback(async () => {
    loadSeqRef.current += 1;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setRoles([]);
    setLoadedUserId(null);
    loadedUserIdRef.current = null;
    setLoading(false);
  }, []);

  const effectiveLoading = loading || (Boolean(userId) && loadedUserId !== userId);
  const primaryRole = useMemo(() => resolvePrimaryRole(roles), [roles]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      roles,
      primaryRole,
      loading: effectiveLoading,
      signOut,
      refreshUserData,
    }),
    [session, profile, roles, primaryRole, effectiveLoading, signOut, refreshUserData],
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
