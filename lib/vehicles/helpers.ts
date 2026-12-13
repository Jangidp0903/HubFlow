import type {
  VehicleCreatorRole,
  VehicleRecord,
  VehicleStatus,
} from "@/lib/validations/vehicle";

export function canManageVehicles(
  role: string
): role is "hub_manager" | "hub_operator" {
  return role === "hub_manager" || role === "hub_operator";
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

interface RawAssignment {
  partyType?: string | null;
  partyName?: string | null;
  partyPhone?: string | null;
  batchId?: string | null;
  deployedAt?: Date | null;
}

export function serializeVehicle(
  doc: {
    _id: unknown;
    vehicleNo: string;
    chassisNo: string;
    hub: unknown;
    status: VehicleStatus;
    isDeployed?: boolean;
    activeAssignment?: RawAssignment | null;
    createdBy: unknown;
    createdByName: string;
    createdByRole: VehicleCreatorRole;
    createdAt?: Date;
  },
  hubNameOverride?: string
): VehicleRecord {
  const { hubId, hubName } = extractHubInfo(doc.hub, hubNameOverride);
  const isDeployed = Boolean(doc.isDeployed);
  const rawAssignment = doc.activeAssignment;
  const hasAssignment =
    isDeployed &&
    rawAssignment &&
    (rawAssignment.partyType === "Rider" ||
      rawAssignment.partyType === "Vendor" ||
      rawAssignment.partyType === "RSA");

  return {
    id: String(doc._id),
    vehicleNo: doc.vehicleNo,
    chassisNo: doc.chassisNo,
    hubId,
    hubName,
    status: doc.status,
    isDeployed,
    activeAssignment: hasAssignment
      ? {
          partyType: rawAssignment.partyType as "Rider" | "Vendor" | "RSA",
          partyName: rawAssignment.partyName ?? "",
          partyPhone: rawAssignment.partyPhone ?? "",
          batchId: rawAssignment.batchId ?? "",
          deployedAt: rawAssignment.deployedAt
            ? new Date(rawAssignment.deployedAt).toISOString()
            : new Date().toISOString(),
        }
      : null,
    createdById: String(doc.createdBy),
    createdByName: doc.createdByName,
    createdByRole: doc.createdByRole,
    createdAt: doc.createdAt
      ? doc.createdAt.toISOString()
      : new Date().toISOString(),
  };
}
