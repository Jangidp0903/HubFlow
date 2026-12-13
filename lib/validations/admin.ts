import { z } from "zod";

export const ADMIN_ROLES = ["Admin"] as const;
export const ADMIN_STATUSES = ["Active", "Inactive"] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];
export type AdminStatus = (typeof ADMIN_STATUSES)[number];

const PHONE_REGEX = /^(\+?\d{1,3}[\s-]?)?\d{10}$/;

const baseAdminFields = {
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name cannot exceed 80 characters.")
    .regex(
      /^[a-zA-Z\s.'-]+$/,
      "Name can only contain letters, spaces, dots, hyphens, or apostrophes."
    ),
  email: z
    .string()
    .trim()
    .min(1, "Email is required.")
    .email("Please enter a valid email address.")
    .max(120, "Email cannot exceed 120 characters.")
    .toLowerCase(),
  phone: z
    .string()
    .trim()
    .min(1, "Phone number is required.")
    .refine(
      (val) => PHONE_REGEX.test(val.replace(/\s+/g, " ").trim()),
      "Enter a valid 10-digit phone number (optional country code)."
    ),
  role: z.literal("Admin").default("Admin"),
  status: z.enum(ADMIN_STATUSES, {
    error: "Please select Active or Inactive status.",
  }),
};

export const adminFormSchema = z.object({
  ...baseAdminFields,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password cannot exceed 128 characters.")
    .regex(/[A-Za-z]/, "Password must contain at least one letter.")
    .regex(/[0-9]/, "Password must contain at least one number."),
});

export const adminUpdateSchema = z.object({
  ...baseAdminFields,
  password: z
    .string()
    .optional()
    .transform((val) => (val === undefined ? "" : val))
    .refine(
      (val) => val.length === 0 || val.length >= 8,
      "Password must be at least 8 characters."
    )
    .refine(
      (val) => val.length === 0 || val.length <= 128,
      "Password cannot exceed 128 characters."
    )
    .refine(
      (val) => val.length === 0 || /[A-Za-z]/.test(val),
      "Password must contain at least one letter."
    )
    .refine(
      (val) => val.length === 0 || /[0-9]/.test(val),
      "Password must contain at least one number."
    ),
});

export const adminStatusUpdateSchema = z.object({
  status: z.enum(ADMIN_STATUSES, {
    error: "Invalid status value.",
  }),
});

export type AdminFormValues = z.infer<typeof adminFormSchema>;

export type AdminFieldErrors = Partial<Record<keyof AdminFormValues, string>>;

export interface AdminRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: AdminRole;
  status: AdminStatus;
  createdAt: string;
}

export function extractAdminFieldErrors(
  issues: z.ZodIssue[]
): AdminFieldErrors {
  const fieldErrors: AdminFieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0] as keyof AdminFormValues | undefined;
    if (field && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }
  return fieldErrors;
}
