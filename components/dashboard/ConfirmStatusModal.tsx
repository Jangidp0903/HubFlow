"use client";

import React from "react";
import { AlertTriangle, Loader2, ShieldCheck, X } from "lucide-react";

interface ConfirmStatusModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  variant: "danger" | "primary";
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmStatusModal({
  open,
  title,
  description,
  confirmLabel,
  variant,
  loading = false,
  onCancel,
  onConfirm,
}: ConfirmStatusModalProps) {
  if (!open) return null;

  const isDanger = variant === "danger";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2937]/40 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-status-title"
    >
      <div className="w-full max-w-sm rounded-lg border border-[#E5E7EB] bg-white">
        <div className="flex items-start justify-between gap-3 border-b border-[#E5E7EB] px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                isDanger
                  ? "border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]"
                  : "border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]"
              }`}
            >
              {isDanger ? (
                <AlertTriangle className="h-4 w-4" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="confirm-status-title"
                className="text-sm font-semibold text-[#1F2937]"
              >
                {title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                {description}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close confirmation modal"
            className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#1F2937] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 px-4 py-3 sm:px-5 sm:py-3.5 [&>button]:flex-1 sm:[&>button]:flex-initial">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="h-9 cursor-pointer rounded-lg border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#4B5563] hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60 ${
              isDanger
                ? "bg-[#DC2626] hover:bg-[#B91C1C]"
                : "bg-[#166B5B] hover:bg-[#115447]"
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Updating...</span>
              </>
            ) : (
              <span>{confirmLabel}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
