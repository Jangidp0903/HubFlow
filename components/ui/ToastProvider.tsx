"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastOptions {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastEntry extends Required<Pick<ToastOptions, "title" | "variant" | "duration">> {
  id: string;
  description?: string;
}

interface ToastApi {
  show: (options: ToastOptions) => string;
  success: (title: string, description?: string, duration?: number) => string;
  error: (title: string, description?: string, duration?: number) => string;
  warning: (title: string, description?: string, duration?: number) => string;
  info: (title: string, description?: string, duration?: number) => string;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

const DEFAULT_DURATION = 4000;
const MAX_VISIBLE_TOASTS = 4;

const VARIANT_CONFIG: Record<
  ToastVariant,
  {
    accentBar: string;
    iconBox: string;
    progressBar: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  success: {
    accentBar: "bg-[#166B5B]",
    iconBox: "border-[#A7F3D0] bg-[#ECFDF5] text-[#166B5B]",
    progressBar: "bg-[#166B5B]",
    Icon: CheckCircle2,
  },
  error: {
    accentBar: "bg-[#DC2626]",
    iconBox: "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]",
    progressBar: "bg-[#DC2626]",
    Icon: AlertCircle,
  },
  warning: {
    accentBar: "bg-[#D97706]",
    iconBox: "border-[#FDE68A] bg-[#FEF3C7] text-[#B45309]",
    progressBar: "bg-[#D97706]",
    Icon: AlertTriangle,
  },
  info: {
    accentBar: "bg-[#2563EB]",
    iconBox: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]",
    progressBar: "bg-[#2563EB]",
    Icon: Info,
  },
};

function ToastCard({
  entry,
  onDismiss,
}: {
  entry: ToastEntry;
  onDismiss: (id: string) => void;
}) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(entry.duration);
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const config = VARIANT_CONFIG[entry.variant];
  const Icon = config.Icon;

  useEffect(() => {
    if (entry.duration <= 0) return;

    if (paused) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (startedAtRef.current > 0) {
        remainingRef.current = Math.max(
          0,
          remainingRef.current - (Date.now() - startedAtRef.current)
        );
      }
      return;
    }

    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      onDismiss(entry.id);
    }, remainingRef.current);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [entry.duration, entry.id, onDismiss, paused]);

  return (
    <div
      role={entry.variant === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="animate-toast-enter relative flex w-full overflow-hidden rounded-lg border border-[#E5E7EB] bg-white"
    >
      {/* Left Solid Accent Bar */}
      <div className={`w-1 shrink-0 ${config.accentBar}`} />

      <div className="flex flex-1 items-start gap-3 p-3.5">
        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${config.iconBox}`}
        >
          <Icon className="h-4 w-4" />
        </div>

        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-xs font-semibold text-[#1F2937]">{entry.title}</p>
          {entry.description && (
            <p className="mt-0.5 text-xs leading-relaxed text-[#4B5563]">
              {entry.description}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onDismiss(entry.id)}
          aria-label="Dismiss notification"
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent text-[#6B7280] transition-colors hover:border-[#E5E7EB] hover:bg-[#F7F9FA] hover:text-[#1F2937]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Bottom Auto-dismiss Progress Bar */}
      {entry.duration > 0 && (
        <div className="absolute right-0 bottom-0 left-1 h-0.5 bg-[#F3F4F6]">
          <div
            style={{
              animationDuration: `${entry.duration}ms`,
              animationPlayState: paused ? "paused" : "running",
            }}
            className={`animate-toast-progress h-full w-full ${config.progressBar}`}
          />
        </div>
      )}
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastEntry[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((options: ToastOptions): string => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nextEntry: ToastEntry = {
      id,
      title: options.title,
      description: options.description,
      variant: options.variant ?? "info",
      duration: options.duration ?? DEFAULT_DURATION,
    };

    setToasts((prev) => [nextEntry, ...prev].slice(0, MAX_VISIBLE_TOASTS));
    return id;
  }, []);

  const toastApi = useMemo<ToastApi>(
    () => ({
      show: (options) => pushToast(options),
      success: (title, description, duration) =>
        pushToast({ title, description, variant: "success", duration }),
      error: (title, description, duration) =>
        pushToast({ title, description, variant: "error", duration }),
      warning: (title, description, duration) =>
        pushToast({ title, description, variant: "warning", duration }),
      info: (title, description, duration) =>
        pushToast({ title, description, variant: "info", duration }),
      dismiss,
    }),
    [dismiss, pushToast]
  );

  return (
    <ToastContext.Provider value={toastApi}>
      {children}

      {/* Fixed Top-Right Flat Toast Stack */}
      <div
        role="region"
        aria-label="Toast notifications"
        aria-live="polite"
        className="pointer-events-none fixed top-3 right-3 z-[60] flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2 sm:top-4 sm:right-4 sm:w-[calc(100vw-2rem)] sm:gap-2.5 print:hidden"
      >
        {toasts.map((entry) => (
          <div key={entry.id} className="pointer-events-auto">
            <ToastCard entry={entry} onDismiss={dismiss} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider.");
  }
  return ctx;
}
