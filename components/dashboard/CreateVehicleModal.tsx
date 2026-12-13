"use client";

import React, { useState } from "react";
import { Building2, Check, Hash, Loader2, Truck } from "lucide-react";
import { FormModal } from "@/components/ui/FormModal";
import { useToast } from "@/components/ui/ToastProvider";
import {
  VEHICLE_STATUSES,
  vehicleFormSchema,
  type VehicleFormValues,
  type VehicleRecord,
  type VehicleStatus,
} from "@/lib/validations/vehicle";

interface CreateVehicleModalProps {
  open: boolean;
  editingVehicle?: VehicleRecord | null;
  userHubName: string;
  onClose: () => void;
  onSaved: (vehicle: VehicleRecord, isEdit: boolean) => void;
}

const STATUS_OPTION_STYLES: Record<
  VehicleStatus,
  { selectedCard: string; selectedCheck: string }
> = {
  RFD: {
    selectedCard: "border-[#166B5B] bg-[#E8F3F0] text-[#166B5B]",
    selectedCheck: "border-[#166B5B] bg-[#166B5B] text-white",
  },
  "RFD without Battery": {
    selectedCard: "border-[#F59E0B] bg-[#FFFBEB] text-[#92400E]",
    selectedCheck: "border-[#D97706] bg-[#D97706] text-white",
  },
  "Without No Plate": {
    selectedCard: "border-[#3B82F6] bg-[#EFF6FF] text-[#1E40AF]",
    selectedCheck: "border-[#2563EB] bg-[#2563EB] text-white",
  },
  Down: {
    selectedCard: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
    selectedCheck: "border-[#DC2626] bg-[#DC2626] text-white",
  },
};

function getInitialValues(
  editingVehicle?: VehicleRecord | null,
): VehicleFormValues {
  if (editingVehicle) {
    return {
      vehicleNo: editingVehicle.vehicleNo,
      chassisNo: editingVehicle.chassisNo,
      status: editingVehicle.status,
    };
  }

  return {
    vehicleNo: "",
    chassisNo: "",
    status: "RFD",
  };
}

export function CreateVehicleModal({
  open,
  editingVehicle,
  userHubName,
  onClose,
  onSaved,
}: CreateVehicleModalProps) {
  const toast = useToast();
  const isEdit = Boolean(editingVehicle);
  const [values, setValues] = useState<VehicleFormValues>(() =>
    getInitialValues(editingVehicle),
  );
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const updateField = <K extends keyof VehicleFormValues>(
    field: K,
    value: VehicleFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleClose = () => {
    if (submitting) return;
    setValues(getInitialValues(editingVehicle));
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = vehicleFormSchema.safeParse(values);
    if (!parsed.success) {
      toast.error(
        "Validation Error",
        parsed.error.issues[0]?.message ?? "Please check the form fields.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const endpoint = isEdit
        ? `/api/vehicles/${editingVehicle!.id}`
        : "/api/vehicles";
      const method = isEdit ? "PATCH" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const data = (await response.json().catch(() => ({}))) as {
        vehicle?: VehicleRecord;
        error?: string;
      };

      if (!response.ok) {
        toast.error(
          isEdit ? "Could not update vehicle" : "Could not add vehicle",
          data.error ?? "Please verify the submitted details.",
        );
        setSubmitting(false);
        return;
      }

      if (data.vehicle) {
        onSaved(data.vehicle, isEdit);
      }

      toast.success(
        isEdit ? "Vehicle Updated" : "Vehicle Added",
        isEdit
          ? `${parsed.data.chassisNo} has been updated.`
          : `${parsed.data.vehicleNo || parsed.data.chassisNo} has been registered.`,
      );
      setSubmitting(false);
      onClose();
    } catch {
      toast.error("Network Error", "Unable to reach server. Please retry.");
      setSubmitting(false);
    }
  };

  const assignedHubDisplay =
    editingVehicle?.hubName || userHubName || "No hub assigned";

  return (
    <FormModal
      open={open}
      titleId="vehicle-modal-title"
      title={isEdit ? "Edit Vehicle" : "Add Vehicle"}
      subtitle={
        isEdit
          ? "Update vehicle registration, chassis number, or status."
          : "Register a new vehicle for your assigned hub."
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
                <span>{isEdit ? "Saving..." : "Adding..."}</span>
              </>
            ) : (
              <span>{isEdit ? "Save Changes" : "Add Vehicle"}</span>
            )}
          </button>
        </>
      }
    >
      {/* Assigned Hub (Auto-fetched from logged-in user) */}
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#374151]">
          Hub (Auto-assigned)
        </span>
        <div className="flex h-9 items-center gap-2.5 rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] px-3 text-sm font-medium text-[#374151]">
          <Building2 className="h-4 w-4 shrink-0 text-[#166B5B]" />
          <span className="truncate">{assignedHubDisplay}</span>
        </div>
      </div>

      {/* Vehicle No. */}
      <div>
        <label
          htmlFor="vehicle-no"
          className="mb-1.5 block text-xs font-semibold text-[#374151]"
        >
          Vehicle No.
        </label>
        <div className="relative">
          <Truck className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            id="vehicle-no"
            type="text"
            value={values.vehicleNo}
            onChange={(e) =>
              updateField("vehicleNo", e.target.value.toUpperCase())
            }
            placeholder="e.g. UP16AB1234"
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-3 pl-9 text-sm text-[#1F2937] uppercase placeholder:normal-case placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Chassis No. */}
      <div>
        <label
          htmlFor="chassis-no"
          className="mb-1.5 block text-xs font-semibold text-[#374151]"
        >
          Chassis No.
        </label>
        <div className="relative">
          <Hash className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            id="chassis-no"
            type="text"
            value={values.chassisNo}
            onChange={(e) =>
              updateField("chassisNo", e.target.value.toUpperCase())
            }
            placeholder="e.g. MD2A11CZ9KWL01234"
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-3 pl-9 text-sm text-[#1F2937] uppercase placeholder:normal-case placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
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
          aria-label="Vehicle status"
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        >
          {VEHICLE_STATUSES.map((statusOption) => {
            const isSelected = values.status === statusOption;
            const styles = STATUS_OPTION_STYLES[statusOption];

            return (
              <button
                key={statusOption}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateField("status", statusOption)}
                className={`flex h-10 cursor-pointer items-center gap-2.5 rounded-lg border px-3 text-left text-xs font-semibold transition-colors ${
                  isSelected
                    ? styles.selectedCard
                    : "border-[#E5E7EB] bg-[#F7F9FA] text-[#4B5563] hover:bg-white"
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                    isSelected
                      ? styles.selectedCheck
                      : "border-[#D1D5DB] bg-white"
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" />}
                </span>
                <span className="truncate">{statusOption}</span>
              </button>
            );
          })}
        </div>
      </div>
    </FormModal>
  );
}
