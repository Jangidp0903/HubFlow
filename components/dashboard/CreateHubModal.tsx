"use client";

import React, { useState } from "react";
import { Building2, Check, Loader2, MapPin } from "lucide-react";
import { FormModal } from "@/components/ui/FormModal";
import { useToast } from "@/components/ui/ToastProvider";
import {
  HUB_STATUSES,
  hubFormSchema,
  type HubFormValues,
  type HubRecord,
} from "@/lib/validations/hub";

interface CreateHubModalProps {
  open: boolean;
  editingHub?: HubRecord | null;
  onClose: () => void;
  onSaved: (hub: HubRecord, isEdit: boolean) => void;
}

function getInitialValues(editingHub?: HubRecord | null): HubFormValues {
  if (editingHub) {
    return {
      hubName: editingHub.hubName,
      hubLocation: editingHub.hubLocation,
      status: editingHub.status,
    };
  }

  return {
    hubName: "",
    hubLocation: "",
    status: "Active",
  };
}

export function CreateHubModal({
  open,
  editingHub,
  onClose,
  onSaved,
}: CreateHubModalProps) {
  const toast = useToast();
  const isEdit = Boolean(editingHub);
  const [values, setValues] = useState<HubFormValues>(() =>
    getInitialValues(editingHub)
  );
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const updateField = <K extends keyof HubFormValues>(
    field: K,
    value: HubFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleClose = () => {
    if (submitting) return;
    setValues(getInitialValues(editingHub));
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = hubFormSchema.safeParse(values);
    if (!parsed.success) {
      toast.error(
        "Validation Error",
        parsed.error.issues[0]?.message ?? "Please check the form fields."
      );
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isEdit ? `/api/hubs/${editingHub!.id}` : "/api/hubs";
      const method = isEdit ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = (await response.json().catch(() => ({}))) as {
        hub?: HubRecord;
        error?: string;
      };

      if (!response.ok) {
        toast.error(
          isEdit ? "Could not update hub" : "Could not create hub",
          data.error ?? "Please verify the submitted details."
        );
        setSubmitting(false);
        return;
      }

      if (data.hub) {
        onSaved(data.hub, isEdit);
      }

      toast.success(
        isEdit ? "Hub Updated" : "Hub Created",
        isEdit
          ? `${parsed.data.hubName} has been updated.`
          : `${parsed.data.hubName} has been created.`
      );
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
      titleId="hub-modal-title"
      title={isEdit ? "Edit Hub" : "Create Hub"}
      subtitle={
        isEdit
          ? "Update hub name, location, or operational status."
          : "Register a new dispatch hub in MongoDB."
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
              <span>{isEdit ? "Save Changes" : "Create Hub"}</span>
            )}
          </button>
        </>
      }
    >
          {/* Hub Name */}
          <div>
            <label
              htmlFor="hub-name"
              className="mb-1.5 block text-xs font-semibold text-[#374151]"
            >
              Hub Name
            </label>
            <div className="relative">
              <Building2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                id="hub-name"
                type="text"
                value={values.hubName}
                onChange={(e) => updateField("hubName", e.target.value)}
                placeholder="e.g. Sector 62 Hub"
                className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-3 pl-9 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Hub Location */}
          <div>
            <label
              htmlFor="hub-location"
              className="mb-1.5 block text-xs font-semibold text-[#374151]"
            >
              Hub Location
            </label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                id="hub-location"
                type="text"
                value={values.hubLocation}
                onChange={(e) => updateField("hubLocation", e.target.value)}
                placeholder="e.g. Sector 62, Noida"
                className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-3 pl-9 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Status Custom Tab Checkbox */}
          <div>
            <span className="mb-1.5 block text-xs font-semibold text-[#374151]">
              Status
            </span>
            <div
              role="radiogroup"
              aria-label="Hub status"
              className="grid grid-cols-2 gap-2.5"
            >
              {HUB_STATUSES.map((statusOption) => {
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
