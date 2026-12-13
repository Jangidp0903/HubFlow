import type { HubLocation, NavItem } from "@/types/dashboard";

export const NAV_ITEMS: NavItem[] = [
  { id: "overview", label: "Overview", href: "/", group: "operations" },
  {
    id: "vehicles",
    label: "Vehicle Management",
    href: "/vehicles",
    group: "operations",
  },
  {
    id: "daily-operations",
    label: "Daily Operations",
    href: "/daily-operations",
    group: "operations",
  },
  {
    id: "eod-report",
    label: "EOD Report",
    href: "/eod-report",
    group: "operations",
  },
  {
    id: "hubs",
    label: "Hubs",
    href: "/hubs",
    group: "management",
    allowedRoles: ["super_admin", "admin"],
  },
  {
    id: "admins",
    label: "Admin",
    href: "/admin",
    group: "management",
    allowedRoles: ["super_admin"],
  },
  {
    id: "users",
    label: "Users",
    href: "/users",
    group: "management",
    allowedRoles: ["super_admin", "admin"],
  },
  {
    id: "salary-slip",
    label: "Salary Slip",
    href: "/salary-slip",
    group: "management",
  },
  { id: "settings", label: "Settings", href: "/settings", group: "management" },
];

export const SECTOR_62_HUB: HubLocation = {
  id: "sec-62",
  name: "Sector 62 Hub",
  code: "SEC-62",
  city: "Noida",
};
