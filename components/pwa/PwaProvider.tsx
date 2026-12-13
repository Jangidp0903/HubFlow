"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { PlusSquare, Share, Smartphone, WifiOff, X } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

interface PwaContextValue {
  canInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isOffline: boolean;
  promptInstall: () => Promise<void>;
}

const PwaContext = createContext<PwaContextValue | null>(null);

export function usePwa(): PwaContextValue {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error("usePwa must be used within a PwaProvider.");
  }
  return ctx;
}

const noopSubscribe = () => () => {};

function getIsIOS(): boolean {
  const ua = navigator.userAgent;
  const isAppleHandheld =
    /iPad|iPhone|iPod/.test(ua) &&
    !(window as unknown as { MSStream?: unknown }).MSStream;
  const isIPadOS =
    navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return isAppleHandheld || isIPadOS;
}

function getIsStandalone(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    nav.standalone === true ||
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: window-controls-overlay)").matches
  );
}

function subscribeStandalone(callback: () => void): () => void {
  const standaloneQuery = window.matchMedia("(display-mode: standalone)");
  const overlayQuery = window.matchMedia(
    "(display-mode: window-controls-overlay)"
  );
  standaloneQuery.addEventListener("change", callback);
  overlayQuery.addEventListener("change", callback);
  window.addEventListener("appinstalled", callback);
  return () => {
    standaloneQuery.removeEventListener("change", callback);
    overlayQuery.removeEventListener("change", callback);
    window.removeEventListener("appinstalled", callback);
  };
}

function subscribeOnlineStatus(callback: () => void): () => void {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

export function PwaProvider({ children }: { children: React.ReactNode }) {
  const toast = useToast();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  const isIOS = useSyncExternalStore(noopSubscribe, getIsIOS, () => false);
  const isInstalled = useSyncExternalStore(
    subscribeStandalone,
    getIsStandalone,
    () => false
  );
  const isOffline = useSyncExternalStore(
    subscribeOnlineStatus,
    () => !navigator.onLine,
    () => false
  );

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", {
          scope: "/",
          updateViaCache: "none",
        })
        .catch(() => {
          // Ignore registration failures in unsupported environments
        });
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIosGuideOpen(false);
      toast.success(
        "HubFlow Installed",
        "App added to your device for quick access."
      );
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [toast]);

  const promptInstall = useCallback(async () => {
    if (isInstalled) return;

    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }

    if (isIOS) {
      setIosGuideOpen(true);
    }
  }, [deferredPrompt, isIOS, isInstalled]);

  const canInstall = !isInstalled && (Boolean(deferredPrompt) || isIOS);

  const value = useMemo<PwaContextValue>(
    () => ({
      canInstall,
      isInstalled,
      isIOS,
      isOffline,
      promptInstall,
    }),
    [canInstall, isInstalled, isIOS, isOffline, promptInstall]
  );

  return (
    <PwaContext.Provider value={value}>
      {isOffline && (
        <div
          role="status"
          className="sticky top-0 z-50 flex items-center justify-center gap-2 border-b border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-xs font-medium text-[#92400E] print:hidden"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>You are offline. Reconnect to sync hub operations.</span>
        </div>
      )}

      {children}

      {/* iOS Safari Add to Home Screen Instructions Modal */}
      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1F2937]/45 p-3 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
        >
          <div className="w-full max-w-sm overflow-hidden rounded-xl border border-[#E5E7EB] bg-white shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]">
                  <Smartphone className="h-4 w-4" />
                </div>
                <div>
                  <h2
                    id="ios-install-title"
                    className="text-sm font-semibold text-[#1F2937]"
                  >
                    Install HubFlow on iOS
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Add to your iPhone or iPad Home Screen
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                aria-label="Close install instructions"
                className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-3 p-4 text-xs text-[#374151]">
              <div className="flex items-start gap-3 rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#166B5B] text-[11px] font-bold text-white">
                  1
                </span>
                <p className="leading-relaxed">
                  Tap the{" "}
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1F2937]">
                    Share <Share className="inline h-3.5 w-3.5 text-[#166B5B]" />
                  </span>{" "}
                  button in Safari&apos;s toolbar.
                </p>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#166B5B] text-[11px] font-bold text-white">
                  2
                </span>
                <p className="leading-relaxed">
                  Scroll down and tap{" "}
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1F2937]">
                    Add to Home Screen{" "}
                    <PlusSquare className="inline h-3.5 w-3.5 text-[#166B5B]" />
                  </span>
                  , then tap <span className="font-semibold">Add</span>.
                </p>
              </div>
            </div>

            <div className="border-t border-[#E5E7EB] bg-[#F7F9FA] px-4 py-3">
              <button
                type="button"
                onClick={() => setIosGuideOpen(false)}
                className="h-9 w-full cursor-pointer rounded-lg bg-[#166B5B] text-xs font-semibold text-white hover:bg-[#115447]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </PwaContext.Provider>
  );
}
