"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Boxes,
  Building2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Radio,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  X,
} from "lucide-react";
import { PwaInstallButton } from "@/components/pwa/PwaInstallButton";
import { NAV_ITEMS } from "@/data/dashboardData";
import { AUTH_ROLE_LABELS, type AuthRole } from "@/lib/security/tokens";
import type { NavSectionId } from "@/types/dashboard";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  userRole: AuthRole;
  userHubName?: string;
}

const SECTION_ICONS: Record<
  NavSectionId,
  React.ComponentType<{ className?: string }>
> = {
  overview: LayoutDashboard,
  vehicles: Truck,
  "daily-operations": ArrowLeftRight,
  "eod-report": ClipboardCheck,
  hubs: Building2,
  admins: ShieldCheck,
  users: Users,
  "salary-slip": FileText,
  settings: Settings,
};

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  userRole,
  userHubName,
}: SidebarProps) {
  const pathname = usePathname();
  const roleLabel = AUTH_ROLE_LABELS[userRole];
  const isHubUser =
    userRole === "hub_manager" || userRole === "hub_operator";

  useEffect(() => {
    if (!mobileOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseMobile();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);
  const statusCardEyebrow =
    isHubUser && userHubName ? roleLabel : "Access Role";
  const statusCardTitle = isHubUser && userHubName ? userHubName : roleLabel;

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.allowedRoles || item.allowedRoles.includes(userRole)
  );

  const operationsItems = visibleNavItems.filter(
    (item) => item.group === "operations"
  );
  const managementItems = visibleNavItems.filter(
    (item) => item.group === "management"
  );

  const isRouteActive = (href: string): boolean => {
    if (href === "/") {
      return pathname === "/";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderNavGroup = (
    title: string,
    items: typeof NAV_ITEMS,
    isCompact: boolean
  ) => {
    if (items.length === 0) {
      return null;
    }

    return (
      <div className="space-y-1">
      {!isCompact && (
        <p className="px-3 pb-1 text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
          {title}
        </p>
      )}

      {items.map((item) => {
        const Icon = SECTION_ICONS[item.id];
        const isActive = isRouteActive(item.href);

        return (
          <Link
            key={item.id}
            href={item.href}
            onClick={onCloseMobile}
            title={isCompact ? item.label : undefined}
            aria-current={isActive ? "page" : undefined}
            className={`group flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              isCompact ? "justify-center px-2" : "justify-start"
            } ${
              isActive
                ? "border border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]"
                : "border border-transparent text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#1F2937]"
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 ${
                isActive
                  ? "text-[#166B5B]"
                  : "text-[#6B7280] group-hover:text-[#1F2937]"
              }`}
            />
            {!isCompact && <span className="truncate">{item.label}</span>}
          </Link>
        );
      })}
    </div>
    );
  };

  const sidebarBody = (isCompact: boolean, isMobile: boolean) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Header */}
      <div
        className={`flex h-16 shrink-0 items-center border-b border-[#E5E7EB] ${
          isCompact ? "justify-center px-3" : "justify-between px-4"
        }`}
      >
        {isCompact && !isMobile ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="group/logo relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg focus:outline-none"
          >
            <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-[#166B5B] text-white opacity-100 transition-all duration-300 ease-in-out group-hover/logo:scale-90 group-hover/logo:opacity-0 group-focus-visible/logo:opacity-0">
              <Boxes className="h-5 w-5" />
            </span>
            <span className="absolute inset-0 flex scale-90 items-center justify-center rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B] opacity-0 transition-all duration-300 ease-in-out group-hover/logo:scale-100 group-hover/logo:opacity-100 group-focus-visible/logo:scale-100 group-focus-visible/logo:opacity-100">
              <ChevronRight className="h-4 w-4" />
            </span>
          </button>
        ) : (
          <>
            <Link
              href="/"
              className="flex cursor-pointer items-center gap-2.5 overflow-hidden"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#166B5B] text-white">
                <Boxes className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-[#1F2937]">
                  HubFlow
                </p>
                <p className="truncate text-[11px] font-medium text-[#6B7280]">
                  Hub Operations
                </p>
              </div>
            </Link>

            {isMobile ? (
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#1F2937]"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onToggleCollapse}
                aria-label="Collapse sidebar"
                className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E5E7EB] text-[#6B7280] transition-colors duration-200 hover:bg-[#F3F4F6] hover:text-[#1F2937] lg:flex"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
            )}
          </>
        )}
      </div>

      {/* Navigation Links */}
      <nav
        aria-label="Dashboard navigation"
        className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-3 py-5"
      >
        {renderNavGroup("Operations", operationsItems, isCompact)}
        {renderNavGroup("Management", managementItems, isCompact)}
      </nav>

      {/* Bottom Role / Hub Status */}
      <div className="shrink-0 border-t border-[#E5E7EB] p-2.5">
        {isCompact ? (
          <>
            <PwaInstallButton variant="compact-sidebar" />
            <div
              title={`${statusCardTitle} · Live`}
              className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]"
            >
              <Radio className="h-4 w-4" />
            </div>
          </>
        ) : (
          <>
            <PwaInstallButton variant="sidebar" />
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] px-3 py-2">
              <div className="min-w-0">
                <p className="text-[10px] font-semibold tracking-wider text-[#6B7280] uppercase">
                  {statusCardEyebrow}
                </p>
                <p className="truncate text-xs font-semibold text-[#1F2937]">
                  {statusCardTitle}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded border border-[#A7F3D0] bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-semibold text-[#065F46]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#166B5B]" />
                Live
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-[#E5E7EB] bg-white transition-[width] duration-300 ease-in-out lg:block print:hidden ${
          collapsed ? "w-[72px]" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-dvh pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
          {sidebarBody(collapsed, false)}
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <div
            className="fixed inset-0 bg-[#1F2937]/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 h-dvh w-[min(82vw,17.5rem)] border-r border-[#E5E7EB] bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-xl">
            {sidebarBody(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
