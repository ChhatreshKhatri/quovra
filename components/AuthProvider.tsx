"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useToast } from "./ToastProvider";
import type { AuthSession, UserProfile } from "@/types";

interface AuthContextValue {
  session: AuthSession | null;
  ready: boolean;
  login: (session: AuthSession) => void;
  updateUser: (user: UserProfile) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const STORAGE_KEY = "Profile";
const CHANNEL_NAME = "quovra-auth";

function readStoredSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    return parsed?.token && parsed?.result?._id ? parsed : null;
  } catch {
    window.localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);

  const broadcast = (type: "login" | "logout") => {
    if (typeof BroadcastChannel !== "undefined") {
      try {
        const ch = new BroadcastChannel(CHANNEL_NAME);
        ch.postMessage({ type });
        ch.close();
      } catch {
        // ignore channel errors
      }
    }
  };

  useEffect(() => {
    const verifyServerSession = async (stored: AuthSession | null) => {
      if (!stored) return;
      try {
        const res = await fetch("/api/user/me", {
          headers: { Authorization: `Bearer ${stored.token}` },
          cache: "no-store",
        });
        if (res.status === 401) {
          // Account deleted or token expired/invalid — sign out everywhere
          setSession(null);
          window.localStorage.removeItem(STORAGE_KEY);
          broadcast("logout");
          void fetch("/api/user/logout", { method: "POST" }).catch(() => {});
          return;
        }
        if (res.ok) {
          const data = await res.json();
          if (data?.user?._id) {
            const refreshed: AuthSession = { ...stored, result: data.user };
            setSession(refreshed);
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(refreshed));
            if (data.user.emailVerified === false) {
              const flagKey = `quovra-unverified-toast:${data.user._id}`;
              try {
                if (!window.sessionStorage.getItem(flagKey)) {
                  window.sessionStorage.setItem(flagKey, "1");
                  showToast({
                    title: "Email not verified",
                    message: "Verify your email from Edit profile to keep your account secure.",
                    variant: "info",
                    duration: 6000,
                  });
                }
              } catch {
                // ignore sessionStorage errors
              }
            }
          }
        }
      } catch {
        // Ignore transient network errors — don't log out offline users
      }
    };

    const syncFromStorage = () => {
      const stored = readStoredSession();
      setSession(stored);
      setReady(true);
      if (stored) {
        void verifyServerSession(stored);
      }
    };

    // Defer initial hydration read to avoid synchronous setState-in-effect lint warning
    const timer = setTimeout(syncFromStorage, 0);

    // Cross-tab sync via both localStorage 'storage' event and BroadcastChannel
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) {
        setSession(readStoredSession());
      }
    };
    window.addEventListener("storage", onStorage);

    let channel: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (event) => {
        if (event.data?.type === "logout") {
          setSession(null);
        } else if (event.data?.type === "login") {
          setSession(readStoredSession());
        }
      };
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
      channel?.close();
    };
  }, [showToast]);

  const login = (next: AuthSession) => {
    setSession(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    broadcast("login");
  };

  const updateUser = (user: UserProfile) => {
    setSession((prev) => {
      if (!prev) return null;
      const next = { ...prev, result: user };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      broadcast("login");
      return next;
    });
  };

  const logout = () => {
    setSession(null);
    window.localStorage.removeItem(STORAGE_KEY);
    broadcast("logout");
    // Clear HttpOnly cookie server-side
    fetch("/api/user/logout", { method: "POST", credentials: "same-origin" }).catch(() => {});
  };

  return (
    <AuthContext.Provider value={{ session, ready, login, updateUser, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
