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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AuthSession;
        if (parsed?.token && parsed?.result?._id) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setSession(parsed);
        }
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setReady(true);
    }
  }, []);

  const login = (next: AuthSession) => {
    setSession(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  };

  const updateUser = (user: UserProfile) => {
    setSession((prev) => {
      if (!prev) return null;
      const next = { ...prev, result: user };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    setSession(null);
    window.localStorage.removeItem(STORAGE_KEY);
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
