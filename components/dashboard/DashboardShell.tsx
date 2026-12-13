"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Header } from "@/components/dashboard/Header";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { NAV_ITEMS } from "@/data/dashboardData";
import type { AuthRole } from "@/lib/security/tokens";

interface DashboardUser {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  hubName?: string;
}

interface DashboardShellProps {
  user: DashboardUser;
  children: React.ReactNode;
}

const DashboardSearchContext = createContext<string>("");

export function useDashboardSearch(): string {
  return useContext(DashboardSearchContext);
}

const ACCESS_REFRESH_INTERVAL_MS = 12 * 60 * 1000;

export function DashboardShell({ user, children }: DashboardShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/auth/refresh", { method: "POST" });
        if (res.status === 401) {
          router.replace("/login");
          router.refresh();
        }
      } catch {
        // Ignore transient network failures
      }
    }, ACCESS_REFRESH_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [router]);

  const activeNavTitle = useMemo(() => {
    const matched = NAV_ITEMS.find((item) =>
      item.href === "/"
        ? pathname === "/"
        : pathname === item.href || pathname.startsWith(`${item.href}/`)
    );
    return matched?.label ?? "Overview";
  }, [pathname]);

  return (
    <DashboardSearchContext.Provider value={searchQuery}>
      <div className="flex min-h-dvh overflow-x-clip bg-[#F7F9FA] text-[#1F2937] print:block print:min-h-0 print:bg-white">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          userRole={user.role}
          userHubName={user.hubName}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <Header
            sectionTitle={activeNavTitle}
            userName={user.name}
            userRole={user.role}
            userHubName={user.hubName}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />

          <main className="flex-1 bg-[#F7F9FA] p-3 sm:p-5 lg:p-6 print:bg-white print:p-0">
            <div className="mx-auto max-w-7xl print:max-w-none">{children}</div>
          </main>
        </div>
      </div>
    </DashboardSearchContext.Provider>
  );
}
