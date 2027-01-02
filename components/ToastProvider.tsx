"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "info";

interface ToastItem {
  id: number;
  message: string;
  title?: string;
  variant: ToastVariant;
}

interface ShowToastOptions {
  message: string;
  title?: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastContextValue {
  showToast: (options: ShowToastOptions | string) => void;
  dismissToast: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const VARIANT_STYLES: Record<
  ToastVariant,
  { container: string; icon: typeof Info; iconClass: string }
> = {
  success: {
    container: "border-emerald-200 bg-white text-slate-900",
    icon: CheckCircle2,
    iconClass: "text-emerald-600",
  },
  error: {
    container: "border-red-200 bg-white text-slate-900",
    icon: AlertCircle,
    iconClass: "text-red-600",
  },
  info: {
    container: "border-indigo-200 bg-white text-slate-900",
    icon: Info,
    iconClass: "text-indigo-600",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (input: ShowToastOptions | string) => {
      const opts: ShowToastOptions =
        typeof input === "string" ? { message: input } : input;
      const id = nextIdRef.current++;
      const variant: ToastVariant = opts.variant ?? "info";
      const duration = opts.duration ?? 4000;

      setToasts((prev) => [
        ...prev.slice(-3),
        { id, message: opts.message, title: opts.title, variant },
      ]);

      if (duration > 0) {
        window.setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      {/* Top-center on mobile (avoids floating bottom dock), bottom-right on desktop */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-3 top-16 z-[60] flex flex-col items-center gap-2 md:inset-x-auto md:top-auto md:bottom-5 md:right-5 md:w-full md:max-w-sm md:items-end"
      >
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.variant];
          const Icon = style.icon;
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-sm transition ${style.container}`}
            >
              <Icon
                className={`mt-0.5 h-4 w-4 shrink-0 ${style.iconClass}`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                {toast.title && (
                  <p className="text-xs font-semibold text-slate-900">{toast.title}</p>
                )}
                <p className="text-xs leading-relaxed text-slate-600">{toast.message}</p>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(toast.id)}
                className="rounded-lg p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return ctx;
}
