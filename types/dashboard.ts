import type { AuthRole } from "@/lib/security/tokens";

export type NavSectionId =
  | "overview"
  | "vehicles"
  | "daily-operations"
  | "eod-report"
  | "hubs"
  | "admins"
  | "users"
  | "salary-slip"
  | "settings";

export type HubId = string;

export interface NavItem {
  id: NavSectionId;
  label: string;
  href:
    | "/"
    | "/vehicles"
    | "/daily-operations"
    | "/eod-report"
    | "/hubs"
    | "/admin"
    | "/users"
    | "/salary-slip"
    | "/settings";
  group: "operations" | "management";
  allowedRoles?: AuthRole[];
}

export interface HubLocation {
  id: HubId;
  name: string;
  code: string;
  city: string;
}
