import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { hasAdminAccess } from "@/lib/auth-routing";

type AppRole = "admin" | "support_agent" | "user" | "super_admin";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  roles: AppRole[];
  profile: { full_name: string | null; avatar_url: string | null; phone: string | null } | null;
  hasRole: (role: AppRole) => boolean;
  isAdmin: boolean;
  isAgent: boolean;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const AUTH_TIMEOUT_MS = 8000;

function withTimeout<T>(promise: Promise<T>, fallback: T, ms = AUTH_TIMEOUT_MS): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) => window.setTimeout(() => resolve(fallback), ms)),
  ]);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [profile, setProfile] = useState<AuthContextType["profile"]>(null);

  const fetchUserData = async (userId: string) => {
    try {
      const [rolesRes, profileRes] = await withTimeout(
        Promise.all([
          supabase.from("user_roles").select("role").eq("user_id", userId),
          supabase.from("profiles").select("full_name, avatar_url, phone").eq("user_id", userId).maybeSingle(),
        ]),
        [null, null] as const
      );

      setRoles(rolesRes?.data?.map((r) => r.role as AppRole) || ["user"]);
      setProfile(profileRes?.data || null);
    } catch (error) {
      console.warn("User profile load skipped:", error);
      setRoles(["user"]);
      setProfile(null);
    }
  };

  const syncSessionState = async (nextSession: Session | null) => {
    setSession(nextSession);
    setUser(nextSession?.user ?? null);

    if (nextSession?.user) {
      await fetchUserData(nextSession.user.id);
    } else {
      setRoles([]);
      setProfile(null);
    }

    setLoading(false);
  };

  const refreshProfile = async () => {
    if (user) await fetchUserData(user.id);
  };

  useEffect(() => {
    let active = true;
    const stopLoadingTimer = window.setTimeout(() => {
      if (active) setLoading(false);
    }, AUTH_TIMEOUT_MS);

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Avoid awaiting database calls inside the auth callback; it can freeze navigation in local builds.
      window.setTimeout(() => {
        if (active) void syncSessionState(session);
      }, 0);
    });

    withTimeout(supabase.auth.getSession(), { data: { session: null }, error: null }).then(({ data: { session } }) => {
      if (active) void syncSessionState(session);
    }).catch((error) => {
      console.warn("Session load failed:", error);
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      window.clearTimeout(stopLoadingTimer);
      subscription.unsubscribe();
    };
  }, []);

  const hasRole = (role: AppRole) => roles.includes(role);
  const signOut = async () => {
    setSession(null);
    setUser(null);
    setRoles([]);
    setProfile(null);
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{
      user, session, loading, roles, profile,
      hasRole, isAdmin: hasAdminAccess(roles), isAgent: hasRole("support_agent"),
      signOut, refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    // Fallback prevents white-screen during Vite HMR when the provider's module identity changes.
    return {
      user: null,
      session: null,
      loading: true,
      roles: [],
      profile: null,
      hasRole: () => false,
      isAdmin: false,
      isAgent: false,
      signOut: async () => {},
      refreshProfile: async () => {},
    } as AuthContextType;
  }
  return ctx;
};
