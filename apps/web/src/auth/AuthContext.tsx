import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth as useClerkAuth } from "@clerk/react";
import { ApiError, authApi, type User } from "../api/client";

type AuthStatus = "loading" | "authenticated" | "anonymous" | "error";
type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  accessToken: string | null;
  errorMessage: string | null;
  logout: () => Promise<boolean>;
  updateProfile: (displayName: string) => Promise<void>;
  refreshAccessToken: () => Promise<string | null>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, userId, getToken, signOut } = useClerkAuth();
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [profileStatus, setProfileStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (!isLoaded) {
      setProfileStatus("loading");
      return () => {
        active = false;
      };
    }

    if (!isSignedIn || !userId) {
      setUser(null);
      setAccessToken(null);
      setErrorMessage(null);
      setProfileStatus("ready");
      return () => {
        active = false;
      };
    }

    setProfileStatus("loading");
    void (async () => {
      try {
        const token = await getToken();
        if (!token)
          throw new ApiError("Clerk did not return a session token.", 401);
        const result = await fetchCurrentUser(token);
        if (!active) return;
        setAccessToken(token);
        setUser(result);
        setErrorMessage(null);
        setProfileStatus("ready");
      } catch (error) {
        if (!active) return;
        setUser(null);
        setAccessToken(null);
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "The Nexus API could not load your workspace profile.",
        );
        setProfileStatus("error");
      }
    })();

    return () => {
      active = false;
    };
  }, [getToken, isLoaded, isSignedIn, userId]);

  const refreshAccessToken = useCallback(async () => {
    if (!isLoaded || !isSignedIn) return null;
    const token = await getToken();
    setAccessToken(token);
    return token;
  }, [getToken, isLoaded, isSignedIn]);

  const logout = useCallback(async () => {
    try {
      await signOut();
      setUser(null);
      setAccessToken(null);
      setErrorMessage(null);
      setProfileStatus("ready");
      return true;
    } catch {
      return false;
    }
  }, [signOut]);

  const updateProfile = useCallback(
    async (displayName: string) => {
      if (!isSignedIn) throw new ApiError("Authentication is required.", 401);
      const token = await getToken();
      if (!token) throw new ApiError("Your Clerk session has expired.", 401);
      const result = await authApi.updateProfile(displayName, token);
      setUser(result.user);
      setAccessToken(token);
    },
    [getToken, isSignedIn],
  );

  const status: AuthStatus =
    !isLoaded || (isSignedIn && profileStatus === "loading")
      ? "loading"
      : !isSignedIn
        ? "anonymous"
        : profileStatus === "error"
          ? "error"
          : "authenticated";

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      accessToken,
      errorMessage,
      logout,
      updateProfile,
      refreshAccessToken,
    }),
    [
      status,
      user,
      accessToken,
      errorMessage,
      logout,
      updateProfile,
      refreshAccessToken,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

async function fetchCurrentUser(token: string): Promise<User> {
  const response = await fetch(
    `${import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:3000" : "")}/api/v1/users/me`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  const payload = (await response.json().catch(() => null)) as {
    data?: { user?: User };
    error?: { message?: string };
  } | null;
  if (!response.ok || !payload?.data?.user) {
    throw new ApiError(
      payload?.error?.message ?? "Your Nexus profile could not be loaded.",
      response.status,
    );
  }
  return payload.data.user;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside an AuthProvider.");
  return context;
}
