import type {
  DailyOperationItemRecord,
  DailyOperationRecord,
  DailyOperationSummary,
  OperationDirection,
  OperationType,
  PartyType,
} from "@/lib/validations/dailyOperation";
import type {
  VehicleCreatorRole,
  VehicleRecord,
  VehicleStatus,
} from "@/lib/validations/vehicle";

export function getTodayISTDateString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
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

interface RawOperationItem {
  direction: string;
  vehicle: unknown;
  vehicleNo?: string;
  chassisNo: string;
  previousStatus: string;
  newStatus: string;
}

export function serializeDailyOperation(
  doc: {
    _id: unknown;
    operationType: OperationType;
    partyType: PartyType;
    partyName: string;
    partyPhone?: string;
    hub: unknown;
    operationDate: string;
    items: RawOperationItem[];
    totalOutCount?: number;
    totalInCount?: number;
    createdBy: unknown;
    createdByName: string;
    createdByRole: VehicleCreatorRole;
    createdAt?: Date;
  },
  hubNameOverride?: string
): DailyOperationRecord {
  const { hubId, hubName } = extractHubInfo(doc.hub, hubNameOverride);

  const items: DailyOperationItemRecord[] = (doc.items ?? []).map((item) => ({
    direction: item.direction as OperationDirection,
    vehicleId: String(item.vehicle),
    vehicleNo: item.vehicleNo ?? "",
    chassisNo: item.chassisNo,
    previousStatus: item.previousStatus,
    newStatus: item.newStatus as VehicleStatus | "Deployed",
  }));

  return {
    id: String(doc._id),
    operationType: doc.operationType,
    partyType: doc.partyType,
    partyName: doc.partyName,
    partyPhone: doc.partyPhone ?? "",
    hubId,
    hubName,
    operationDate: doc.operationDate,
    items,
    totalOutCount: doc.totalOutCount ?? 0,
    totalInCount: doc.totalInCount ?? 0,
    createdById: String(doc.createdBy),
    createdByName: doc.createdByName,
    createdByRole: doc.createdByRole,
    createdAt: doc.createdAt
      ? doc.createdAt.toISOString()
      : new Date().toISOString(),
  };
}

export function computeDailySummary(
  operations: DailyOperationRecord[],
  deployedVehicles: VehicleRecord[]
): DailyOperationSummary {
  let totalDeployments = 0;
  let riderDeployments = 0;
  let vendorDeployments = 0;
  let totalReturns = 0;
  let riderReturns = 0;
  let vendorReturns = 0;
  let rsaReturns = 0;
  let totalRecoveries = 0;
  let totalExchanges = 0;
  let rsaOperations = 0;

  for (const op of operations) {
    if (op.partyType === "RSA") {
      rsaOperations += 1;
    }

    if (op.operationType === "Deployment") {
      totalDeployments += op.totalOutCount;
      if (op.partyType === "Rider") riderDeployments += op.totalOutCount;
      if (op.partyType === "Vendor") vendorDeployments += op.totalOutCount;
    } else if (op.operationType === "Return") {
      totalReturns += op.totalInCount;
      if (op.partyType === "Rider") riderReturns += op.totalInCount;
      if (op.partyType === "Vendor") vendorReturns += op.totalInCount;
      if (op.partyType === "RSA") rsaReturns += op.totalInCount;
    } else if (op.operationType === "Recovery") {
      totalRecoveries += op.totalInCount;
    } else if (op.operationType === "Exchange") {
      totalExchanges += 1;
    }
  }

  let activeDeployedRider = 0;
  let activeDeployedVendor = 0;
  for (const vehicle of deployedVehicles) {
    if (vehicle.activeAssignment?.partyType === "Rider") {
      activeDeployedRider += 1;
    } else if (vehicle.activeAssignment?.partyType === "Vendor") {
      activeDeployedVendor += 1;
    }
  }

  return {
    totalDeployments,
    riderDeployments,
    vendorDeployments,
    totalReturns,
    riderReturns,
    vendorReturns,
    rsaReturns,
    totalRecoveries,
    totalExchanges,
    rsaOperations,
    activeDeployedTotal: deployedVehicles.length,
    activeDeployedRider,
    activeDeployedVendor,
  };
}
