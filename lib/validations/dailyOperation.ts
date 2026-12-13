import { z } from "zod";
import {
  VEHICLE_STATUSES,
  type VehicleCreatorRole,
  type VehicleStatus,
} from "@/lib/validations/vehicle";

export const OPERATION_TYPES = [
  "Deployment",
  "Return",
  "Recovery",
  "Exchange",
] as const;

export const PARTY_TYPES = ["Rider", "Vendor", "RSA"] as const;

export type OperationType = (typeof OPERATION_TYPES)[number];
export type PartyType = (typeof PARTY_TYPES)[number];
export type OperationDirection = "OUT" | "IN";

const PHONE_REGEX = /^(\+?\d{1,3}[\s-]?)?\d{10}$/;

export const incomingVehicleInputSchema = z.object({
  vehicleId: z.string().trim().min(1, "Please select a vehicle."),
  newStatus: z.enum(VEHICLE_STATUSES, {
    error: "Please select the vehicle status.",
  }),
});

export const newIncomingVehicleInputSchema = z.object({
  vehicleNo: z
    .string()
    .trim()
    .toUpperCase()
    .max(24, "Vehicle No. cannot exceed 24 characters.")
    .refine(
      (val) => val.length === 0 || val.length >= 4,
      "Vehicle No. must be at least 4 characters if provided."
    )
    .refine(
      (val) => val.length === 0 || /^[A-Z0-9\s-]+$/.test(val),
      "Vehicle No. can only contain letters, numbers, spaces, or hyphens."
    ),
  chassisNo: z
    .string()
    .trim()
    .toUpperCase()
    .min(4, "Chassis No. must be at least 4 characters.")
    .max(40, "Chassis No. cannot exceed 40 characters.")
    .regex(
      /^[A-Z0-9-]+$/,
      "Chassis No. can only contain letters, numbers, and hyphens."
    ),
  newStatus: z.enum(VEHICLE_STATUSES, {
    error: "Please select the vehicle status.",
  }),
});

export const dailyOperationCreateSchema = z
  .object({
    operationType: z.enum(OPERATION_TYPES, {
      error: "Please select a valid operation type.",
    }),
    partyType: z.enum(PARTY_TYPES, {
      error: "Please select Rider, Vendor, or RSA.",
    }),
    partyName: z
      .string()
      .trim()
      .max(80, "Name cannot exceed 80 characters.")
      .optional()
      .transform((val) => val ?? ""),
    partyPhone: z
      .string()
      .trim()
      .optional()
      .transform((val) => (val ?? "").replace(/\s+/g, " ").trim())
      .refine(
        (val) => val.length === 0 || PHONE_REGEX.test(val),
        "Enter a valid 10-digit phone number (optional country code)."
      ),
    operationDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Please choose a valid date.")
      .optional(),
    outgoingVehicleIds: z.array(z.string().trim().min(1)).default([]),
    incomingItems: z.array(incomingVehicleInputSchema).default([]),
    newIncomingVehicles: z.array(newIncomingVehicleInputSchema).default([]),
  })
  .superRefine((data, ctx) => {
    if (data.partyType === "Vendor" && data.partyName.length < 2) {
      ctx.addIssue({
        code: "custom",
        path: ["partyName"],
        message: "Vendor name must be at least 2 characters.",
      });
    }

    if (data.operationType === "Deployment") {
      if (data.partyType === "RSA") {
        ctx.addIssue({
          code: "custom",
          path: ["partyType"],
          message: "Deployment is only applicable for Rider or Vendor.",
        });
      }
      if (data.outgoingVehicleIds.length === 0) {
        ctx.addIssue({
          code: "custom",
          path: ["outgoingVehicleIds"],
          message: "Please select at least one RFD vehicle to deploy.",
        });
      }
      if (
        data.partyType === "Rider" &&
        data.outgoingVehicleIds.length > 1
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["outgoingVehicleIds"],
          message: "Single Rider deployment allows only 1 vehicle.",
        });
      }
    }

    if (
      data.operationType === "Return" ||
      data.operationType === "Recovery"
    ) {
      if (
        data.incomingItems.length === 0 &&
        data.newIncomingVehicles.length === 0
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["incomingItems"],
          message: `Please select or add at least one vehicle for ${data.operationType}.`,
        });
      }
    }

    if (data.operationType === "Exchange") {
      if (data.partyType === "Vendor") {
        ctx.addIssue({
          code: "custom",
          path: ["partyType"],
          message: "Exchange is supported for Rider or RSA.",
        });
      }
      if (data.incomingItems.length !== 1) {
        ctx.addIssue({
          code: "custom",
          path: ["incomingItems"],
          message: "Please select the deployed vehicle coming in for exchange.",
        });
      }
      if (data.outgoingVehicleIds.length !== 1) {
        ctx.addIssue({
          code: "custom",
          path: ["outgoingVehicleIds"],
          message: "Please select 1 RFD replacement vehicle going out.",
        });
      }
      if (
        data.incomingItems[0]?.vehicleId &&
        data.outgoingVehicleIds[0] &&
        data.incomingItems[0].vehicleId === data.outgoingVehicleIds[0]
      ) {
        ctx.addIssue({
          code: "custom",
          path: ["outgoingVehicleIds"],
          message: "Incoming and replacement vehicles must be different.",
        });
      }
    }
  });

export type DailyOperationCreateInput = z.infer<
  typeof dailyOperationCreateSchema
>;

export interface DailyOperationItemRecord {
  direction: OperationDirection;
  vehicleId: string;
  vehicleNo: string;
  chassisNo: string;
  previousStatus: string;
  newStatus: VehicleStatus | "Deployed";
}

export interface DailyOperationRecord {
  id: string;
  operationType: OperationType;
  partyType: PartyType;
  partyName: string;
  partyPhone: string;
  hubId: string;
  hubName: string;
  operationDate: string;
  items: DailyOperationItemRecord[];
  totalOutCount: number;
  totalInCount: number;
  createdById: string;
  createdByName: string;
  createdByRole: VehicleCreatorRole;
  createdAt: string;
}

export interface DailyOperationSummary {
  totalDeployments: number;
  riderDeployments: number;
  vendorDeployments: number;
  totalReturns: number;
  riderReturns: number;
  vendorReturns: number;
  rsaReturns: number;
  totalRecoveries: number;
  totalExchanges: number;
  rsaOperations: number;
  activeDeployedTotal: number;
  activeDeployedRider: number;
  activeDeployedVendor: number;
}
