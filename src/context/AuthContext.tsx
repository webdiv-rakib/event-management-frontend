"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  apiRequest,
  clearTokens,
  getAccessToken,
  setTokens,
} from "@/lib/api";
import type { User } from "@/types";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<User>;
  googleLogin: (idToken: string) => Promise<User>;
  completeSession: (accessToken: string, refreshToken?: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshProfile = useCallback(async (): Promise<User | null> => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      return null;
    }

    try {
      const res = await apiRequest<User>("/auth/profile");
      setUser(res.data);
      return res.data;
    } catch {
      clearTokens();
      setUser(null);
      return null;
    }
  }, []);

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
    async (accessToken: string, refreshToken?: string): Promise<User> => {
      setTokens(accessToken, refreshToken);
      const profileRes = await apiRequest<User>("/auth/profile");
      setUser(profileRes.data);
      return profileRes.data;
    },
    []
  );

  const login = useCallback(
    async (email: string, password: string): Promise<User> => {
      const res = await apiRequest<{
        accessToken: string;
        refreshToken: string;
      }>("/auth/login", {
        method: "POST",
        auth: false,
        body: { email, password },
      });

      return completeSession(res.data.accessToken, res.data.refreshToken);
    },
    [completeSession]
  );

  const googleLogin = useCallback(
    async (idToken: string): Promise<User> => {
      const res = await apiRequest<{
        accessToken: string;
        refreshToken: string;
      }>("/auth/google-login", {
        method: "POST",
        auth: false,
        body: { idToken },
      });

      return completeSession(res.data.accessToken, res.data.refreshToken);
    },
    [completeSession]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest("/auth/logout", { method: "POST", auth: false });
    } catch {
      // ignore network errors on logout
    } finally {
      clearTokens();
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        googleLogin,
        completeSession,
        logout,
        refreshProfile,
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
