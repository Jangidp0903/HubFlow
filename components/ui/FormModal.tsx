"use client";

import React from "react";
import { X } from "lucide-react";

interface FormModalProps {
  open: boolean;
  titleId: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  footer: React.ReactNode;
  children: React.ReactNode;
  maxWidthClassName?: string;
}

/**
 * Reusable modal shell for dashboard forms with an 85% viewport max height
 * and an independently scrollable form body when fields exceed available space.
 */
export function FormModal({
  open,
  titleId,
  title,
  subtitle,
  onClose,
  onSubmit,
  footer,
  children,
  maxWidthClassName = "max-w-md",
}: FormModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F2937]/40 p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className={`flex max-h-[85dvh] w-full ${maxWidthClassName} flex-col overflow-hidden rounded-lg border border-[#E5E7EB] bg-white`}
      >
        {/* Fixed Modal Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-3.5 sm:px-5 sm:py-4">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-base font-semibold text-[#1F2937]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#6B7280]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#1F2937]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form with Scrollable Fields & Fixed Footer */}
        <form
          onSubmit={onSubmit}
          noValidate
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
            {children}
          </div>

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-[#E5E7EB] px-4 py-3 sm:px-5 sm:py-4 [&>button]:flex-1 [&>button]:justify-center sm:[&>button]:flex-initial">
            {footer}
          </div>
        </form>
      </div>
    </div>
  );
}
