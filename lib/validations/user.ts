import { z } from "zod";

export const USER_ROLES = ["Hub Manager", "Hub Operator"] as const;

export const USER_STATUSES = ["Active", "Inactive"] as const;
export const USER_CREATOR_ROLES = ["Super Admin", "Admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];
export type UserStatus = (typeof USER_STATUSES)[number];
export type UserCreatorRole = (typeof USER_CREATOR_ROLES)[number];

const PHONE_REGEX = /^(\+?\d{1,3}[\s-]?)?\d{10}$/;

const baseUserFields = {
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
  role: z.enum(USER_ROLES, {
    error: "Please select a valid user role.",
  }),
  hubId: z.string().trim().min(1, "Please select a hub."),
  status: z.enum(USER_STATUSES, {
    error: "Please select Active or Inactive status.",
  }),
};

export const userFormSchema = z.object({
  ...baseUserFields,
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password cannot exceed 128 characters.")
    .regex(/[A-Za-z]/, "Password must contain at least one letter.")
    .regex(/[0-9]/, "Password must contain at least one number."),
});

export const userUpdateSchema = z.object({
  ...baseUserFields,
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

export const userStatusUpdateSchema = z.object({
  status: z.enum(USER_STATUSES, {
    error: "Invalid status value.",
  }),
});

export type UserFormValues = z.infer<typeof userFormSchema>;

export type UserFieldErrors = Partial<Record<keyof UserFormValues, string>>;

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  hubId: string;
  hubName: string;
  status: UserStatus;
  createdById: string;
  createdByName: string;
  createdByRole: UserCreatorRole;
  createdAt: string;
}

export function extractUserFieldErrors(
  issues: z.ZodIssue[]
): UserFieldErrors {
  const fieldErrors: UserFieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0] as keyof UserFormValues | undefined;
    if (field && !fieldErrors[field]) {
      fieldErrors[field] = issue.message;
    }
  }
  return fieldErrors;
}
