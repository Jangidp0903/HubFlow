import type { DailyOperationRecord } from "@/lib/validations/dailyOperation";
import type {
  EodClosingStockSummary,
  EodHubOption,
  EodHubRow,
  EodMovementSummary,
  EodReportData,
  EodVehicleLogItem,
  EodVendorRow,
} from "@/lib/validations/eodReport";
import type { VehicleRecord } from "@/lib/validations/vehicle";

export function buildEodReportData(params: {
  date: string;
  scopeHubId: string;
  scopeHubName: string;
  hubs: EodHubOption[];
  operations: DailyOperationRecord[];
  vehicles: VehicleRecord[];
}): EodReportData {
  const { date, scopeHubId, scopeHubName, hubs, operations, vehicles } = params;

  const movement: EodMovementSummary = {
    totalDeployments: 0,
    riderDeployments: 0,
    vendorDeployments: 0,
    exchangeDeployments: 0,
    totalVehiclesOut: 0,
    totalReturns: 0,
    riderReturns: 0,
    vendorReturns: 0,
    rsaReturns: 0,
    totalRecoveries: 0,
    riderRecoveries: 0,
    vendorRecoveries: 0,
    rsaRecoveries: 0,
    newVehicleEntries: 0,
    exchangeReturns: 0,
    totalVehiclesIn: 0,
    totalExchanges: 0,
    riderExchanges: 0,
    rsaExchanges: 0,
    rsaOperations: 0,
  };

  const vendorMap = new Map<string, EodVendorRow>();
  const hubMap = new Map<string, EodHubRow>();
  const logs: EodVehicleLogItem[] = [];

  const ensureHubRow = (hubId: string, hubName: string): EodHubRow => {
    const key = hubId || "unassigned";
    let row = hubMap.get(key);
    if (!row) {
      row = {
        hubId: key,
        hubName: hubName || "Unassigned",
        todayDeployed: 0,
        todayReturned: 0,
        todayRecovered: 0,
        todayExchanged: 0,
        closingRfd: 0,
        closingRfdWithoutBattery: 0,
        closingWithoutNoPlate: 0,
        closingDown: 0,
        activeInField: 0,
        totalFleet: 0,
      };
      hubMap.set(key, row);
    }
    return row;
  };

  for (const hub of hubs) {
    if (!scopeHubId || scopeHubId === hub.id) {
      ensureHubRow(hub.id, hub.hubName);
    }
  }

  const ensureVendorRow = (
    rawName: string,
    rawPhone: string
  ): EodVendorRow => {
    const cleanName = rawName.trim() || "Unnamed Vendor";
    const key = cleanName.toLowerCase();
    let row = vendorMap.get(key);
    if (!row) {
      row = {
        vendorName: cleanName,
        vendorPhone: rawPhone.trim(),
        todayDeployed: 0,
        todayReturned: 0,
        todayRecovered: 0,
        activeWithVendor: 0,
      };
      vendorMap.set(key, row);
    } else if (!row.vendorPhone && rawPhone.trim()) {
      row.vendorPhone = rawPhone.trim();
    }
    return row;
  };

  for (const op of operations) {
    const hubRow = ensureHubRow(op.hubId, op.hubName);

    if (op.partyType === "RSA") {
      movement.rsaOperations += 1;
    }

    if (op.operationType === "Deployment") {
      movement.totalDeployments += op.totalOutCount;
      hubRow.todayDeployed += op.totalOutCount;

      if (op.partyType === "Rider") {
        movement.riderDeployments += op.totalOutCount;
      } else if (op.partyType === "Vendor") {
        movement.vendorDeployments += op.totalOutCount;
        const vRow = ensureVendorRow(op.partyName, op.partyPhone);
        vRow.todayDeployed += op.totalOutCount;
      }
    } else if (op.operationType === "Return") {
      movement.totalReturns += op.totalInCount;
      hubRow.todayReturned += op.totalInCount;

      if (op.partyType === "Rider") {
        movement.riderReturns += op.totalInCount;
      } else if (op.partyType === "Vendor") {
        movement.vendorReturns += op.totalInCount;
        const vRow = ensureVendorRow(op.partyName, op.partyPhone);
        vRow.todayReturned += op.totalInCount;
      } else if (op.partyType === "RSA") {
        movement.rsaReturns += op.totalInCount;
      }
    } else if (op.operationType === "Recovery") {
      movement.totalRecoveries += op.totalInCount;
      hubRow.todayRecovered += op.totalInCount;

      if (op.partyType === "Rider") {
        movement.riderRecoveries += op.totalInCount;
      } else if (op.partyType === "Vendor") {
        movement.vendorRecoveries += op.totalInCount;
        const vRow = ensureVendorRow(op.partyName, op.partyPhone);
        vRow.todayRecovered += op.totalInCount;
      } else if (op.partyType === "RSA") {
        movement.rsaRecoveries += op.totalInCount;
      }
    } else if (op.operationType === "Exchange") {
      movement.totalExchanges += 1;
      movement.exchangeDeployments += op.totalOutCount;
      movement.exchangeReturns += op.totalInCount;
      hubRow.todayExchanged += 1;

      if (op.partyType === "Rider") {
        movement.riderExchanges += 1;
      } else if (op.partyType === "RSA") {
        movement.rsaExchanges += 1;
      }
    }

    op.items.forEach((item, index) => {
      if (item.direction === "IN" && item.previousStatus === "New Entry") {
        movement.newVehicleEntries += 1;
      }

      logs.push({
        id: `${op.id}-${index}`,
        operationId: op.id,
        createdAt: op.createdAt,
        operationType: op.operationType,
        partyType: op.partyType,
        partyName: op.partyName,
        partyPhone: op.partyPhone,
        hubName: op.hubName,
        direction: item.direction,
        vehicleNo: item.vehicleNo,
        chassisNo: item.chassisNo,
        previousStatus: item.previousStatus,
        newStatus: item.newStatus,
        recordedByName: op.createdByName,
        recordedByRole: op.createdByRole,
      });
    });
  }

  movement.totalVehiclesOut =
    movement.totalDeployments + movement.exchangeDeployments;
  movement.totalVehiclesIn =
    movement.totalReturns + movement.totalRecoveries + movement.exchangeReturns;

  const closingStock: EodClosingStockSummary = {
    totalFleet: vehicles.length,
    inHubTotal: 0,
    rfd: 0,
    rfdWithoutBattery: 0,
    withoutNoPlate: 0,
    down: 0,
    activeInFieldTotal: 0,
    withRider: 0,
    withVendor: 0,
    withRsa: 0,
  };

  for (const vehicle of vehicles) {
    const hubRow = ensureHubRow(vehicle.hubId, vehicle.hubName);
    hubRow.totalFleet += 1;

    if (vehicle.isDeployed) {
      closingStock.activeInFieldTotal += 1;
      hubRow.activeInField += 1;

      const assignedType = vehicle.activeAssignment?.partyType;
      if (assignedType === "Rider") {
        closingStock.withRider += 1;
      } else if (assignedType === "Vendor") {
        closingStock.withVendor += 1;
        const vRow = ensureVendorRow(
          vehicle.activeAssignment?.partyName ?? "",
          vehicle.activeAssignment?.partyPhone ?? ""
        );
        vRow.activeWithVendor += 1;
      } else if (assignedType === "RSA") {
        closingStock.withRsa += 1;
      }
    } else {
      closingStock.inHubTotal += 1;
      if (vehicle.status === "RFD") {
        closingStock.rfd += 1;
        hubRow.closingRfd += 1;
      } else if (vehicle.status === "RFD without Battery") {
        closingStock.rfdWithoutBattery += 1;
        hubRow.closingRfdWithoutBattery += 1;
      } else if (vehicle.status === "Without No Plate") {
        closingStock.withoutNoPlate += 1;
        hubRow.closingWithoutNoPlate += 1;
      } else if (vehicle.status === "Down") {
        closingStock.down += 1;
        hubRow.closingDown += 1;
      }
    }
  }

  const vendors = Array.from(vendorMap.values()).sort(
    (a, b) =>
      b.activeWithVendor - a.activeWithVendor ||
      b.todayDeployed - a.todayDeployed ||
      a.vendorName.localeCompare(b.vendorName)
  );

  const hubBreakdown = Array.from(hubMap.values()).sort((a, b) =>
    a.hubName.localeCompare(b.hubName)
  );

  return {
    date,
    scopeHubId,
    scopeHubName,
    hubs,
    movement,
    closingStock,
    vendors,
    hubBreakdown,
    logs,
  };
}
