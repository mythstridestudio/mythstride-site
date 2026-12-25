"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError } from "@/lib/api/client";
import {
  AUTH_TOKEN_STORAGE_KEY,
  clearStoredAccessToken,
  loginWithApple,
  loginWithEmail,
  loginWithGoogle,
  readStoredAccessToken,
  writeStoredAccessToken,
} from "@/lib/api/auth";
import type { AppleCredential } from "@/lib/api/social-sign-in";
import type { AuthLoginRequest, AuthLoginResponse, PrivatePlayerProfile } from "@/lib/api/types";
import { getPlayerProfile } from "@/lib/api/player";

export type SignInRequest =
  | { with: "email"; credentials: AuthLoginRequest }
  | { with: "google"; idToken: string }
  | { with: "apple"; credential: AppleCredential };

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  token: string | null;
  user: PrivatePlayerProfile | null;
  status: AuthStatus;
  loading: boolean;
  isAuthenticated: boolean;
  signIn: (request: SignInRequest) => Promise<AuthLoginResponse>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<PrivatePlayerProfile | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const logout = useCallback(() => {
    clearStoredAccessToken();
    setToken(null);
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const loadUser = useCallback(
    async (accessToken: string) => {
      try {
        const profile = await getPlayerProfile(accessToken);
        setUser(profile);
        setStatus("authenticated");
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          logout();
          return;
        }

        setUser(null);
        setStatus("authenticated");
      }
    },
    [logout],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const storedToken = readStoredAccessToken();

      if (!storedToken) {
        setStatus("unauthenticated");
        return;
      }

      setToken(storedToken);
      void loadUser(storedToken);
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadUser]);

  const signIn = useCallback(
    async (request: SignInRequest) => {
      const response = await openSession(request);
      setStatus("loading");
      writeStoredAccessToken(response.token);
      setToken(response.token);
      await loadUser(response.token);
      return response;
    },
    [loadUser],
  );

  const refreshUser = useCallback(async () => {
    if (!token) {
      return;
    }

    await loadUser(token);
  }, [loadUser, token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      user,
      status,
      loading: status === "loading",
      isAuthenticated: status === "authenticated" && Boolean(token),
      signIn,
      logout,
      refreshUser,
    }),
    [logout, refreshUser, signIn, status, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function openSession(request: SignInRequest) {
  switch (request.with) {
    case "email":
      return loginWithEmail(request.credentials);
    case "google":
      return loginWithGoogle(request.idToken);
    case "apple":
      return loginWithApple(request.credential.identityToken, request.credential.nonce);
  }
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return context;
}

export { AUTH_TOKEN_STORAGE_KEY };
