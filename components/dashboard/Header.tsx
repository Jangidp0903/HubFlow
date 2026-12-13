"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, Loader2, LogOut, Menu, Search, X } from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import { AUTH_ROLE_LABELS, type AuthRole } from "@/lib/security/tokens";

interface HeaderProps {
  sectionTitle: string;
  userName: string;
  userRole: AuthRole;
  userHubName?: string;
  onOpenMobileMenu: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Header({
  sectionTitle,
  userName,
  userRole,
  userHubName,
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
}: HeaderProps) {
  const router = useRouter();
  const toast = useToast();
  const [loggingOut, setLoggingOut] = useState(false);

  const roleLabel = AUTH_ROLE_LABELS[userRole];
  const breadcrumbLabel = userHubName
    ? `${roleLabel} · ${userHubName}`
    : roleLabel;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Signed out", "Your session has been ended safely.");
    } catch {
      toast.info("Signed out", "Session cleared.");
    } finally {
      router.replace("/login");
      router.refresh();
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 sm:px-6 print:hidden">
      {/* Left: Mobile Toggle + Breadcrumb Title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#1F2937] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="min-w-0">
          <div className="hidden items-center gap-1.5 text-[11px] font-medium text-[#6B7280] sm:flex">
            <span>HubFlow</span>
            <ChevronRight className="h-3 w-3" />
            <span className="truncate text-[#166B5B]">{breadcrumbLabel}</span>
          </div>
          <h1 className="truncate text-base font-semibold tracking-tight text-[#1F2937] sm:text-lg">
            {sectionTitle}
          </h1>
        </div>
      </div>

      {/* Right: Search & Profile */}
      <div className="flex items-center gap-3">
        {/* Global Search */}
        <div className="relative hidden w-56 md:block lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search ID, driver, route..."
            aria-label="Search shipments and drivers"
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-8 pl-9 text-sm text-[#1F2937] placeholder:text-[#6B7280] focus:border-[#166B5B] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#6B7280] hover:text-[#1F2937]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* User Profile & Sign Out */}
        <div className="flex items-center gap-2.5 md:border-l md:border-[#E5E7EB] md:pl-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full border border-[#B7DBD2] bg-[#E8F3F0] text-xs font-semibold text-[#166B5B]">
            {getInitials(userName)}
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-xs font-semibold text-[#1F2937]">{userName}</p>
            <p className="text-[11px] text-[#6B7280]">{roleLabel}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title="Sign out"
            aria-label="Sign out"
            className="ml-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#1F2937] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loggingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
