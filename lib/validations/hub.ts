import { z } from "zod";

export const HUB_STATUSES = ["Active", "Inactive"] as const;
export const HUB_CREATOR_ROLES = ["Super Admin", "Admin"] as const;

export type HubStatus = (typeof HUB_STATUSES)[number];
export type HubCreatorRole = (typeof HUB_CREATOR_ROLES)[number];

export const hubFormSchema = z.object({
  hubName: z
    .string()
    .trim()
    .min(2, "Hub name must be at least 2 characters.")
    .max(80, "Hub name cannot exceed 80 characters.")
    .regex(
      /^[a-zA-Z0-9\s.,'()&-]+$/,
      "Hub name contains unsupported characters."
    ),
  hubLocation: z
    .string()
    .trim()
    .min(2, "Hub location must be at least 2 characters.")
    .max(120, "Hub location cannot exceed 120 characters."),
  status: z.enum(HUB_STATUSES, {
    error: "Please select Active or Inactive status.",
  }),
});

export const hubStatusUpdateSchema = z.object({
  status: z.enum(HUB_STATUSES, {
    error: "Invalid status value.",
  }),
});

export type HubFormValues = z.infer<typeof hubFormSchema>;

export interface HubRecord {
  id: string;
  hubName: string;
  hubLocation: string;
  status: HubStatus;
  createdById: string;
  createdByName: string;
  createdByRole: HubCreatorRole;
  createdAt: string;
}
