import type {
  UserCreatorRole,
  UserRecord,
  UserRole,
  UserStatus,
} from "@/lib/validations/user";

export function canManageUsers(role: string): role is "super_admin" | "admin" {
  return role === "super_admin" || role === "admin";
}

export function formatUserCreatorRole(model: string): UserCreatorRole {
  return model === "SuperAdmin" ? "Super Admin" : "Admin";
}

interface PopulatedHubRef {
  _id?: unknown;
  hubName?: string;
}

function extractHubInfo(
  hub: unknown,
  hubNameOverride?: string
): { hubId: string; hubName: string } {
  if (!hub) {
    return { hubId: "", hubName: hubNameOverride ?? "" };
  }

  if (typeof hub === "object" && "hubName" in (hub as PopulatedHubRef)) {
    const populated = hub as PopulatedHubRef;
    return {
      hubId: populated._id ? String(populated._id) : "",
      hubName: populated.hubName ?? hubNameOverride ?? "",
    };
  }

  return {
    hubId: String(hub),
    hubName: hubNameOverride ?? "",
  };
}

export function serializeUser(
  doc: {
    _id: unknown;
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    hub?: unknown;
    status: UserStatus;
    createdBy: unknown;
    createdByModel: string;
    createdByName: string;
    createdAt?: Date;
  },
  hubNameOverride?: string
): UserRecord {
  const { hubId, hubName } = extractHubInfo(doc.hub, hubNameOverride);

  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    role: doc.role,
    hubId,
    hubName,
    status: doc.status,
    createdById: String(doc.createdBy),
    createdByName: doc.createdByName,
    createdByRole: formatUserCreatorRole(doc.createdByModel),
    createdAt: doc.createdAt
      ? doc.createdAt.toISOString()
      : new Date().toISOString(),
  };
}
