import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ApiError,
  authApi,
  type SessionPayload,
  type User,
} from "../api/client";

type AuthStatus = "loading" | "authenticated" | "anonymous";
type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  accessToken: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (
    displayName: string,
    email: string,
    password: string,
  ) => Promise<void>;
  logout: () => Promise<boolean>;
  updateProfile: (displayName: string) => Promise<void>;
  refreshAccessToken: () => Promise<string | null>;
};
type Session = SessionPayload;
const AuthContext = createContext<AuthContextValue | null>(null);

// Refresh tokens rotate on use. Share an in-flight restore across Strict Mode remounts.
let refreshInFlight: Promise<SessionPayload> | null = null;
function requestRefresh() {
  if (!refreshInFlight) {
    refreshInFlight = authApi.refresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [session, setSession] = useState<Session | null>(null);
  const acceptSession = useCallback((next: Session) => {
    setSession(next);
    setStatus("authenticated");
  }, []);
  const clearSession = useCallback(() => {
    setSession(null);
    setStatus("anonymous");
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const next = await requestRefresh();
      acceptSession(next);
      return next;
    } catch {
      clearSession();
      return null;
    }
  }, [acceptSession, clearSession]);

  useEffect(() => {
    let active = true;
    requestRefresh()
      .then((next) => {
        if (active) acceptSession(next);
      })
      .catch(() => {
        if (active) clearSession();
      });
    return () => {
      active = false;
    };
  }, [acceptSession, clearSession]);

  const refreshAccessToken = useCallback(async () => {
    const refreshed = await refreshSession();
    return refreshed?.accessToken ?? null;
  }, [refreshSession]);

  const login = useCallback(
    async (email: string, password: string) => {
      acceptSession(await authApi.login(email, password));
    },
    [acceptSession],
  );

  const register = useCallback(
    async (displayName: string, email: string, password: string) => {
      await authApi.register(displayName, email, password);
    },
    [],
  );

  const logout = useCallback(async () => {
    let revoked = false;
    try {
      revoked = (await authApi.logout()).loggedOut;
    } catch {
      /* Clear credentials locally even if the API is unavailable. */
    } finally {
      clearSession();
    }
    return revoked;
  }, [clearSession]);

  const updateProfile = useCallback(
    async (displayName: string) => {
      if (!session) throw new ApiError("Authentication is required.", 401);
      try {
        const result = await authApi.updateProfile(
          displayName,
          session.accessToken,
        );
        acceptSession({ ...session, user: result.user });
      } catch (cause) {
        if (!(cause instanceof ApiError) || cause.status !== 401) throw cause;
        const refreshed = await refreshSession();
        if (!refreshed) throw new ApiError("Your session has expired.", 401);
        const result = await authApi.updateProfile(
          displayName,
          refreshed.accessToken,
        );
        acceptSession({ ...refreshed, user: result.user });
      }
    },
    [acceptSession, refreshSession, session],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user: session?.user ?? null,
      accessToken: session?.accessToken ?? null,
      login,
      register,
      logout,
      updateProfile,
      refreshAccessToken,
    }),
    [
      status,
      session,
      login,
      register,
      logout,
      updateProfile,
      refreshAccessToken,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside an AuthProvider.");
  return context;
}
