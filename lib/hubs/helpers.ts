import type {
  HubCreatorRole,
  HubRecord,
  HubStatus,
} from "@/lib/validations/hub";

export function canManageHubs(role: string): role is "super_admin" | "admin" {
  return role === "super_admin" || role === "admin";
}

export function formatHubCreatorRole(model: string): HubCreatorRole {
  return model === "SuperAdmin" ? "Super Admin" : "Admin";
}

export function escapeHubRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function serializeHub(doc: {
  _id: unknown;
  hubName: string;
  hubLocation: string;
  status: HubStatus;
  createdBy: unknown;
  createdByModel: string;
  createdByName: string;
  createdAt?: Date;
}): HubRecord {
  return {
    id: String(doc._id),
    hubName: doc.hubName,
    hubLocation: doc.hubLocation,
    status: doc.status,
    createdById: String(doc.createdBy),
    createdByName: doc.createdByName,
    createdByRole: formatHubCreatorRole(doc.createdByModel),
    createdAt: doc.createdAt
      ? doc.createdAt.toISOString()
      : new Date().toISOString(),
  };
}
