"use client";

import { createContext, useContext, useEffect, useState } from "react";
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
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const syncFromStorage = () => {
      setSession(readStoredSession());
      setReady(true);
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
  }, []);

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
