"use client";

import React, { useState } from "react";
import {
  Building2,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  User,
} from "lucide-react";
import { FormModal } from "@/components/ui/FormModal";
import { useToast } from "@/components/ui/ToastProvider";
import type { HubRecord } from "@/lib/validations/hub";
import {
  USER_ROLES,
  USER_STATUSES,
  userFormSchema,
  userUpdateSchema,
  type UserFormValues,
  type UserRecord,
} from "@/lib/validations/user";

interface CreateUserModalProps {
  open: boolean;
  editingUser?: UserRecord | null;
  hubs: HubRecord[];
  onClose: () => void;
  onSaved: (user: UserRecord, isEdit: boolean) => void;
}

function getInitialValues(editingUser?: UserRecord | null): UserFormValues {
  if (editingUser) {
    return {
      name: editingUser.name,
      email: editingUser.email,
      phone: editingUser.phone,
      role: editingUser.role,
      hubId: editingUser.hubId,
      status: editingUser.status,
      password: "",
    };
  }

  return {
    name: "",
    email: "",
    phone: "",
    role: "Hub Operator",
    hubId: "",
    status: "Active",
    password: "",
  };
}

export function CreateUserModal({
  open,
  editingUser,
  hubs,
  onClose,
  onSaved,
}: CreateUserModalProps) {
  const toast = useToast();
  const isEdit = Boolean(editingUser);
  const [values, setValues] = useState<UserFormValues>(() =>
    getInitialValues(editingUser),
  );
  const selectableHubs = hubs.filter(
    (hub) => hub.status === "Active" || hub.id === editingUser?.hubId,
  );
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const updateField = <K extends keyof UserFormValues>(
    field: K,
    value: UserFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleClose = () => {
    if (submitting) return;
    setValues(getInitialValues(editingUser));
    setShowPassword(false);
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const schema = isEdit ? userUpdateSchema : userFormSchema;
    const parsed = schema.safeParse(values);

    if (!parsed.success) {
      toast.error(
        "Validation Error",
        parsed.error.issues[0]?.message ?? "Please check the form fields.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isEdit ? `/api/users/${editingUser!.id}` : "/api/users";
      const method = isEdit ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = (await response.json().catch(() => ({}))) as {
        user?: UserRecord;
        error?: string;
      };

      if (!response.ok) {
        toast.error(
          isEdit ? "Could not update user" : "Could not create user",
          data.error ?? "Please verify the submitted details.",
        );
        setSubmitting(false);
        return;
      }

      if (data.user) {
        onSaved(data.user, isEdit);
      }

      toast.success(
        isEdit ? "User Updated" : "User Created",
        isEdit
          ? `${parsed.data.name} has been updated.`
          : `${parsed.data.name} has been added as ${parsed.data.role}.`,
      );
      setShowPassword(false);
      setSubmitting(false);
      onClose();
    } catch {
      toast.error("Network Error", "Unable to reach server. Please retry.");
      setSubmitting(false);
    }
  };

  return (
    <FormModal
      open={open}
      titleId="user-modal-title"
      title={isEdit ? "Edit User" : "Create User"}
      subtitle={
        isEdit
          ? "Update user details, role, or password."
          : "Add a new hub user account to HubFlow."
      }
      onClose={handleClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="h-9 cursor-pointer rounded-lg border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#4B5563] hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#166B5B] px-4 text-xs font-semibold text-white hover:bg-[#115447] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>{isEdit ? "Saving..." : "Creating..."}</span>
              </>
            ) : (
              <span>{isEdit ? "Save Changes" : "Create User"}</span>
            )}
          </button>
        </>
      }
    >
      {/* Name */}
      <div>
        <label
          htmlFor="user-name"
          className="mb-1.5 block text-xs font-semibold text-[#374151]"
        >
          Name
        </label>
        <div className="relative">
          <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            id="user-name"
            type="text"
            value={values.name}
            onChange={(e) => updateField("name", e.target.value)}
            placeholder="e.g. Amit Verma"
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-3 pl-9 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Email */}
      <div>
        <label
          htmlFor="user-email"
          className="mb-1.5 block text-xs font-semibold text-[#374151]"
        >
          Email
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            id="user-email"
            type="email"
            value={values.email}
            onChange={(e) => updateField("email", e.target.value)}
            placeholder="amit@hubflow.in"
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-3 pl-9 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Phone No */}
      <div>
        <label
          htmlFor="user-phone"
          className="mb-1.5 block text-xs font-semibold text-[#374151]"
        >
          Phone No
        </label>
        <div className="relative">
          <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            id="user-phone"
            type="tel"
            value={values.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            placeholder="9811024510 or +91 9811024510"
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-3 pl-9 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Role Custom Tab Checkbox */}
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#374151]">
          Role
        </span>
        <div
          role="radiogroup"
          aria-label="User role"
          className="grid grid-cols-2 gap-2.5"
        >
          {USER_ROLES.map((roleOption) => {
            const isSelected = values.role === roleOption;

            return (
              <button
                key={roleOption}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateField("role", roleOption)}
                className={`flex h-10 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-left text-xs font-semibold transition-colors ${
                  isSelected
                    ? "border-[#166B5B] bg-[#E8F3F0] text-[#166B5B]"
                    : "border-[#E5E7EB] bg-[#F7F9FA] text-[#4B5563] hover:bg-white"
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    isSelected
                      ? "border-[#166B5B] bg-[#166B5B] text-white"
                      : "border-[#D1D5DB] bg-white"
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" />}
                </span>
                <span className="truncate">{roleOption}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Hub */}
      <div>
        <label
          htmlFor="user-hub"
          className="mb-1.5 block text-xs font-semibold text-[#374151]"
        >
          Hub
        </label>
        <div className="relative">
          <Building2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <select
            id="user-hub"
            value={values.hubId}
            onChange={(e) => updateField("hubId", e.target.value)}
            className="h-9 w-full cursor-pointer appearance-none rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-9 pl-9 text-sm text-[#1F2937] focus:border-[#166B5B] focus:bg-white focus:outline-none"
          >
            <option value="">
              {selectableHubs.length === 0
                ? "No active hubs available"
                : "Select a hub"}
            </option>
            {selectableHubs.map((hub) => (
              <option key={hub.id} value={hub.id}>
                {hub.hubName} — {hub.hubLocation}
                {hub.status === "Inactive" ? " (Inactive)" : ""}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
        </div>
      </div>

      {/* Password */}
      <div>
        <label
          htmlFor="user-password"
          className="mb-1.5 block text-xs font-semibold text-[#374151]"
        >
          {isEdit ? "New Password" : "Password"}
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            id="user-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={values.password}
            onChange={(e) => updateField("password", e.target.value)}
            placeholder={
              isEdit
                ? "Leave blank to keep current password"
                : "Min 8 chars with letter & number"
            }
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-10 pl-9 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-[#6B7280] hover:text-[#1F2937]"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Status Custom Tab Checkbox */}
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#374151]">
          Status
        </span>
        <div
          role="radiogroup"
          aria-label="User status"
          className="grid grid-cols-2 gap-2.5"
        >
          {USER_STATUSES.map((statusOption) => {
            const isSelected = values.status === statusOption;
            const isActiveOption = statusOption === "Active";

            return (
              <button
                key={statusOption}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateField("status", statusOption)}
                className={`flex h-10 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                  isSelected
                    ? isActiveOption
                      ? "border-[#166B5B] bg-[#E8F3F0] text-[#166B5B]"
                      : "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]"
                    : "border-[#E5E7EB] bg-[#F7F9FA] text-[#4B5563] hover:bg-white"
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    isSelected
                      ? isActiveOption
                        ? "border-[#166B5B] bg-[#166B5B] text-white"
                        : "border-[#DC2626] bg-[#DC2626] text-white"
                      : "border-[#D1D5DB] bg-white"
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" />}
                </span>
                <span>{statusOption}</span>
              </button>
            );
          })}
        </div>
      </div>
    </FormModal>
  );
}
