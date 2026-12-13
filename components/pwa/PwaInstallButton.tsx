"use client";

import React from "react";
import { Download } from "lucide-react";
import { usePwa } from "@/components/pwa/PwaProvider";

interface PwaInstallButtonProps {
  variant?: "sidebar" | "compact-sidebar" | "header" | "login";
}

export function PwaInstallButton({
  variant = "sidebar",
}: PwaInstallButtonProps) {
  const { canInstall, isIOS, promptInstall } = usePwa();

  if (!canInstall) return null;

  if (variant === "compact-sidebar") {
    return (
      <button
        type="button"
        onClick={() => void promptInstall()}
        title="Install HubFlow App"
        aria-label="Install HubFlow App"
        className="mx-auto mb-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B] transition-colors hover:bg-[#d7ebe5]"
      >
        <Download className="h-4 w-4" />
      </button>
    );
  }

  if (variant === "header") {
    return (
      <button
        type="button"
        onClick={() => void promptInstall()}
        title={isIOS ? "Add HubFlow to Home Screen" : "Install HubFlow App"}
        aria-label="Install HubFlow App"
        className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] px-2.5 text-xs font-semibold text-[#166B5B] transition-colors hover:bg-[#d7ebe5]"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
      </button>
    );
  }

  if (variant === "login") {
    return (
      <button
        type="button"
        onClick={() => void promptInstall()}
        className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] px-4 py-2.5 text-xs font-semibold text-[#166B5B] transition-colors hover:bg-[#d7ebe5]"
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>
          {isIOS ? "Add HubFlow to Home Screen (iOS)" : "Install HubFlow App"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void promptInstall()}
      className="mb-2 flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] px-3 py-2 text-left transition-colors hover:bg-[#d7ebe5]"
    >
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold text-[#166B5B]">
          Install HubFlow
        </p>
        <p className="truncate text-[10px] text-[#065F46]">
          {isIOS ? "Add to Home Screen" : "Get desktop & mobile app"}
        </p>
      </div>
      <Download className="h-4 w-4 shrink-0 text-[#166B5B]" />
    </button>
  );
}
