import type {
  OperationDirection,
  OperationType,
  PartyType,
} from "@/lib/validations/dailyOperation";
import type { VehicleCreatorRole, VehicleStatus } from "@/lib/validations/vehicle";

export interface EodMovementSummary {
  totalDeployments: number;
  riderDeployments: number;
  vendorDeployments: number;
  exchangeDeployments: number;
  totalVehiclesOut: number;
  totalReturns: number;
  riderReturns: number;
  vendorReturns: number;
  rsaReturns: number;
  totalRecoveries: number;
  riderRecoveries: number;
  vendorRecoveries: number;
  rsaRecoveries: number;
  newVehicleEntries: number;
  exchangeReturns: number;
  totalVehiclesIn: number;
  totalExchanges: number;
  riderExchanges: number;
  rsaExchanges: number;
  rsaOperations: number;
}

export interface EodClosingStockSummary {
  totalFleet: number;
  inHubTotal: number;
  rfd: number;
  rfdWithoutBattery: number;
  withoutNoPlate: number;
  down: number;
  activeInFieldTotal: number;
  withRider: number;
  withVendor: number;
  withRsa: number;
}

export interface EodVendorRow {
  vendorName: string;
  vendorPhone: string;
  todayDeployed: number;
  todayReturned: number;
  todayRecovered: number;
  activeWithVendor: number;
}

export interface EodHubRow {
  hubId: string;
  hubName: string;
  todayDeployed: number;
  todayReturned: number;
  todayRecovered: number;
  todayExchanged: number;
  closingRfd: number;
  closingRfdWithoutBattery: number;
  closingWithoutNoPlate: number;
  closingDown: number;
  activeInField: number;
  totalFleet: number;
}

export interface EodVehicleLogItem {
  id: string;
  operationId: string;
  createdAt: string;
  operationType: OperationType;
  partyType: PartyType;
  partyName: string;
  partyPhone: string;
  hubName: string;
  direction: OperationDirection;
  vehicleNo: string;
  chassisNo: string;
  previousStatus: string;
  newStatus: VehicleStatus | "Deployed";
  recordedByName: string;
  recordedByRole: VehicleCreatorRole;
}

export interface EodHubOption {
  id: string;
  hubName: string;
}

export interface EodReportData {
  date: string;
  scopeHubId: string;
  scopeHubName: string;
  hubs: EodHubOption[];
  movement: EodMovementSummary;
  closingStock: EodClosingStockSummary;
  vendors: EodVendorRow[];
  hubBreakdown: EodHubRow[];
  logs: EodVehicleLogItem[];
}
