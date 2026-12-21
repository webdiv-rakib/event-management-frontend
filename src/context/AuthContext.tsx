"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { clearTokens, setTokens } from "@/lib/axios";
import {
  clearDemoUser,
  getDemoUser,
  isDemoAuthEnabled,
  setDemoUser,
  type DemoRole,
} from "@/lib/demo-auth";
import { authService } from "@/services/auth.service";
import type { AuthSessionResponse, Role, User } from "@/types";

export const AUTH_QUERY_KEY = ["auth", "me"] as const;

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  googleLogin: (idToken: string) => Promise<User>;
  loginAsDemo: (role: DemoRole) => User | null;
  completeSession: (
    sessionOrAccessToken: AuthSessionResponse | string,
    refreshToken?: string
  ) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<User | null>;
  hasRole: (roles: Role | Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const syncUser = useCallback(
    (nextUser: User | null) => {
      setUser(nextUser);
      if (nextUser) {
        queryClient.setQueryData(AUTH_QUERY_KEY, nextUser);
      } else {
        queryClient.removeQueries({ queryKey: AUTH_QUERY_KEY });
      }
    },
    [queryClient]
  );

  // Cookie-first session hydration: check dev demo session first, then /auth/me
  const refreshProfile = useCallback(async (): Promise<User | null> => {
    if (isDemoAuthEnabled()) {
      const demoUser = getDemoUser();
      if (demoUser) {
        syncUser(demoUser);
        return demoUser;
      }
    }

    try {
      const res = await authService.getMe();
      syncUser(res.data);
      return res.data;
    } catch {
      clearTokens();
      syncUser(null);
      return null;
    }
  }, [syncUser]);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshProfile();
      if (active) setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshProfile]);

  const completeSession = useCallback(
    async (
      sessionOrAccessToken: AuthSessionResponse | string,
      refreshToken?: string
    ): Promise<User> => {
      clearDemoUser();

      if (typeof sessionOrAccessToken === "string") {
        setTokens(sessionOrAccessToken, refreshToken);
        const profileRes = await authService.getMe();
        syncUser(profileRes.data);
        return profileRes.data;
      }

      if (sessionOrAccessToken.accessToken) {
        setTokens(
          sessionOrAccessToken.accessToken,
          sessionOrAccessToken.refreshToken
        );
      }

      if (sessionOrAccessToken.user) {
        syncUser(sessionOrAccessToken.user);
        return sessionOrAccessToken.user;
      }

      const profileRes = await authService.getMe();
      syncUser(profileRes.data);
      return profileRes.data;
    },
    [syncUser]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const res = await authService.login({ email, password });
      return completeSession(res.data);
    },
    [completeSession]
  );

  const googleLogin = useCallback(
    async (idToken: string): Promise<User> => {
      const res = await authService.googleLogin({ idToken });
      return completeSession(res.data);
    },
    [completeSession]
  );

  const loginAsDemo = useCallback(
    (role: DemoRole): User | null => {
      if (!isDemoAuthEnabled()) return null;
      const demoUser = setDemoUser(role);
      if (demoUser) {
        syncUser(demoUser);
      }
      return demoUser;
    },
    [syncUser]
  );

  const logout = useCallback(async () => {
    const activeDemo = getDemoUser();
    try {
      if (!activeDemo) {
        await authService.logout();
      }
    } catch {
      // ignore network errors on logout
    } finally {
      clearDemoUser();
      clearTokens();
      setUser(null);
      queryClient.clear();
    }
  }, [queryClient]);

  const hasRole = useCallback(
    (roles: Role | Role[]) => {
      if (!user) return false;
      const list = Array.isArray(roles) ? roles : [roles];
      return list.includes(user.role);
    },
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        googleLogin,
        loginAsDemo,
        completeSession,
        logout,
        refreshProfile,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
};
