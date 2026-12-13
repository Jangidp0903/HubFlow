import { z } from "zod";

export const VEHICLE_STATUSES = [
  "RFD",
  "RFD without Battery",
  "Without No Plate",
  "Down",
] as const;

export const VEHICLE_CREATOR_ROLES = ["Hub Manager", "Hub Operator"] as const;

export type VehicleStatus = (typeof VEHICLE_STATUSES)[number];
export type VehicleCreatorRole = (typeof VEHICLE_CREATOR_ROLES)[number];

export const vehicleFormSchema = z.object({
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
  status: z.enum(VEHICLE_STATUSES, {
    error: "Please select a valid vehicle status.",
  }),
});

export type VehicleFormValues = z.infer<typeof vehicleFormSchema>;

export type VehicleFieldErrors = Partial<
  Record<keyof VehicleFormValues, string>
>;

export interface VehicleAssignment {
  partyType: "Rider" | "Vendor" | "RSA";
  partyName: string;
  partyPhone: string;
  batchId: string;
  deployedAt: string;
}

export interface VehicleRecord {
  id: string;
  vehicleNo: string;
  chassisNo: string;
  hubId: string;
  hubName: string;
  status: VehicleStatus;
  isDeployed: boolean;
  activeAssignment: VehicleAssignment | null;
  createdById: string;
  createdByName: string;
  createdByRole: VehicleCreatorRole;
  createdAt: string;
}

export function extractVehicleFieldErrors(
  issues: z.ZodIssue[]
): VehicleFieldErrors {
  const fieldErrors: VehicleFieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0] as keyof VehicleFormValues | undefined;
    if (field && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }
  return fieldErrors;
}
