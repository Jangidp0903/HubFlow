"use client";

import React, { useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  Check,
  Hash,
  Loader2,
  Phone,
  Plus,
  Search,
  Truck,
  User,
  X,
} from "lucide-react";
import { FormModal } from "@/components/ui/FormModal";
import { useToast } from "@/components/ui/ToastProvider";
import {
  OPERATION_TYPES,
  type OperationType,
  type PartyType,
} from "@/lib/validations/dailyOperation";
import {
  VEHICLE_STATUSES,
  type VehicleRecord,
  type VehicleStatus,
} from "@/lib/validations/vehicle";

export interface DailyOperationInitialMode {
  operationType: OperationType;
  partyType?: PartyType;
  preselectedDeployedVehicleId?: string;
  partyName?: string;
  partyPhone?: string;
}

interface NewIncomingVehicleDraft {
  tempId: string;
  vehicleNo: string;
  chassisNo: string;
  newStatus: VehicleStatus;
}

interface CreateDailyOperationModalProps {
  open: boolean;
  initialMode?: DailyOperationInitialMode | null;
  availableVehicles: VehicleRecord[];
  deployedVehicles: VehicleRecord[];
  todayDate: string;
  userHubName: string;
  onClose: () => void;
  onSaved: () => void;
}

const ALLOWED_PARTIES: Record<OperationType, readonly PartyType[]> = {
  Deployment: ["Rider", "Vendor"],
  Return: ["Rider", "Vendor", "RSA"],
  Recovery: ["Rider", "Vendor", "RSA"],
  Exchange: ["Rider", "RSA"],
};

const RETURN_STATUS_PILL_STYLES: Record<
  VehicleStatus,
  { active: string; inactive: string }
> = {
  RFD: {
    active: "border-[#166B5B] bg-[#166B5B] text-white",
    inactive: "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F7F9FA]",
  },
  "RFD without Battery": {
    active: "border-[#D97706] bg-[#D97706] text-white",
    inactive: "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F7F9FA]",
  },
  "Without No Plate": {
    active: "border-[#2563EB] bg-[#2563EB] text-white",
    inactive: "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F7F9FA]",
  },
  Down: {
    active: "border-[#DC2626] bg-[#DC2626] text-white",
    inactive: "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F7F9FA]",
  },
};

export function CreateDailyOperationModal({
  open,
  initialMode,
  availableVehicles,
  deployedVehicles,
  todayDate,
  userHubName,
  onClose,
  onSaved,
}: CreateDailyOperationModalProps) {
  const toast = useToast();

  const initialOpType: OperationType =
    initialMode?.operationType ?? "Deployment";
  const allowedInitialParties = ALLOWED_PARTIES[initialOpType];
  const initialParty: PartyType =
    initialMode?.partyType &&
    allowedInitialParties.includes(initialMode.partyType)
      ? initialMode.partyType
      : allowedInitialParties[0];

  const [operationType, setOperationType] =
    useState<OperationType>(initialOpType);
  const [partyType, setPartyType] = useState<PartyType>(initialParty);
  const [partyName, setPartyName] = useState<string>(
    initialMode?.partyName ?? ""
  );
  const [partyPhone, setPartyPhone] = useState<string>(
    initialMode?.partyPhone ?? ""
  );

  const [outgoingIds, setOutgoingIds] = useState<string[]>([]);
  const [incomingStatusMap, setIncomingStatusMap] = useState<
    Record<string, VehicleStatus>
  >(() => {
    if (initialMode?.preselectedDeployedVehicleId) {
      return {
        [initialMode.preselectedDeployedVehicleId]:
          initialOpType === "Exchange" ? "Down" : "RFD",
      };
    }
    return {};
  });
  const [newIncomingVehicles, setNewIncomingVehicles] = useState<
    NewIncomingVehicleDraft[]
  >([]);

  const [availableSearch, setAvailableSearch] = useState("");
  const [deployedSearch, setDeployedSearch] = useState("");

  const [showNewVehicleForm, setShowNewVehicleForm] = useState(false);
  const [newVehicleNo, setNewVehicleNo] = useState("");
  const [newChassisNo, setNewChassisNo] = useState("");
  const [newVehicleStatus, setNewVehicleStatus] =
    useState<VehicleStatus>("RFD");

  const [submitting, setSubmitting] = useState(false);

  const allowedParties = ALLOWED_PARTIES[operationType];

  const availableById = useMemo(
    () => new Map(availableVehicles.map((v) => [v.id, v])),
    [availableVehicles]
  );
  const deployedById = useMemo(
    () => new Map(deployedVehicles.map((v) => [v.id, v])),
    [deployedVehicles]
  );

  const selectedOutgoingVehicles = useMemo(
    () =>
      outgoingIds
        .map((id) => availableById.get(id))
        .filter((v): v is VehicleRecord => Boolean(v)),
    [outgoingIds, availableById]
  );

  const selectedIncomingVehicles = useMemo(
    () =>
      Object.entries(incomingStatusMap)
        .map(([id, status]) => {
          const vehicle = deployedById.get(id);
          return vehicle ? { vehicle, status } : null;
        })
        .filter(
          (entry): entry is { vehicle: VehicleRecord; status: VehicleStatus } =>
            Boolean(entry)
        ),
    [incomingStatusMap, deployedById]
  );

  const trimmedAvailableSearch = availableSearch.trim().toLowerCase();
  const filteredAvailableVehicles = useMemo(() => {
    if (!trimmedAvailableSearch) return [];
    return availableVehicles.filter(
      (v) =>
        v.vehicleNo.toLowerCase().includes(trimmedAvailableSearch) ||
        v.chassisNo.toLowerCase().includes(trimmedAvailableSearch)
    );
  }, [availableVehicles, trimmedAvailableSearch]);

  const trimmedDeployedSearch = deployedSearch.trim().toLowerCase();
  const filteredDeployedVehicles = useMemo(() => {
    if (!trimmedDeployedSearch) return [];
    return deployedVehicles.filter(
      (v) =>
        v.vehicleNo.toLowerCase().includes(trimmedDeployedSearch) ||
        v.chassisNo.toLowerCase().includes(trimmedDeployedSearch) ||
        (v.activeAssignment?.partyName ?? "")
          .toLowerCase()
          .includes(trimmedDeployedSearch)
    );
  }, [deployedVehicles, trimmedDeployedSearch]);

  if (!open) return null;

  const handleOperationTypeChange = (nextType: OperationType) => {
    setOperationType(nextType);
    const nextAllowed = ALLOWED_PARTIES[nextType];
    if (!nextAllowed.includes(partyType)) {
      setPartyType(nextAllowed[0]);
    }
    if (nextType === "Exchange") {
      setOutgoingIds((prev) => prev.slice(0, 1));
      setIncomingStatusMap((prev) => {
        const firstId = Object.keys(prev)[0];
        return firstId ? { [firstId]: prev[firstId] } : {};
      });
      setNewIncomingVehicles([]);
      setShowNewVehicleForm(false);
    }
  };

  const handlePartyTypeChange = (nextParty: PartyType) => {
    setPartyType(nextParty);
    if (operationType === "Deployment" && nextParty === "Rider") {
      setOutgoingIds((prev) => prev.slice(0, 1));
    }
  };

  const toggleOutgoingVehicle = (vehicleId: string) => {
    const isSingleOnly =
      operationType === "Exchange" ||
      (operationType === "Deployment" && partyType === "Rider");

    if (isSingleOnly) {
      setOutgoingIds((prev) => (prev[0] === vehicleId ? [] : [vehicleId]));
      return;
    }

    setOutgoingIds((prev) =>
      prev.includes(vehicleId)
        ? prev.filter((id) => id !== vehicleId)
        : [...prev, vehicleId]
    );
  };

  const handleAddAllMatchedAvailable = () => {
    const matchedIds = filteredAvailableVehicles.map((v) => v.id);
    setOutgoingIds((prev) => Array.from(new Set([...prev, ...matchedIds])));
  };

  const toggleIncomingVehicle = (vehicle: VehicleRecord) => {
    const isExchange = operationType === "Exchange";
    setIncomingStatusMap((prev) => {
      const exists = Boolean(prev[vehicle.id]);
      if (isExchange) {
        if (exists) return {};
        return { [vehicle.id]: "Down" };
      }

      if (exists) {
        const copy = { ...prev };
        delete copy[vehicle.id];
        return copy;
      }

      return { ...prev, [vehicle.id]: "RFD" };
    });
  };

  const setIncomingVehicleStatus = (
    vehicleId: string,
    status: VehicleStatus
  ) => {
    setIncomingStatusMap((prev) => ({ ...prev, [vehicleId]: status }));
  };

  const handleOpenNewVehiclePanel = () => {
    const candidate = deployedSearch.trim().toUpperCase();
    setNewVehicleNo(candidate);
    setNewChassisNo("");
    setNewVehicleStatus("RFD");
    setShowNewVehicleForm(true);
  };

  const handleAddNewVehicleToReturnList = () => {
    const normalizedVehicleNo = newVehicleNo
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase();
    const normalizedChassisNo = newChassisNo.trim().toUpperCase();

    if (normalizedChassisNo.length < 4) {
      toast.error(
        "Validation Error",
        "Chassis No. must be at least 4 characters."
      );
      return;
    }
    if (!/^[A-Z0-9-]+$/.test(normalizedChassisNo)) {
      toast.error(
        "Validation Error",
        "Chassis No. can only contain letters, numbers, and hyphens."
      );
      return;
    }
    if (
      normalizedVehicleNo.length > 0 &&
      (normalizedVehicleNo.length < 4 ||
        !/^[A-Z0-9\s-]+$/.test(normalizedVehicleNo))
    ) {
      toast.error(
        "Validation Error",
        "Enter a valid Vehicle No. (min 4 characters) or leave it blank."
      );
      return;
    }

    if (
      newIncomingVehicles.some((item) => item.chassisNo === normalizedChassisNo)
    ) {
      toast.error(
        "Duplicate Entry",
        "This Chassis No. is already added to the list."
      );
      return;
    }
    if (
      normalizedVehicleNo.length > 0 &&
      newIncomingVehicles.some((item) => item.vehicleNo === normalizedVehicleNo)
    ) {
      toast.error(
        "Duplicate Entry",
        "This Vehicle No. is already added to the list."
      );
      return;
    }

    setNewIncomingVehicles((prev) => [
      ...prev,
      {
        tempId: `${Date.now()}-${Math.random()}`,
        vehicleNo: normalizedVehicleNo,
        chassisNo: normalizedChassisNo,
        newStatus: newVehicleStatus,
      },
    ]);
    setNewVehicleNo("");
    setNewChassisNo("");
    setNewVehicleStatus("RFD");
    setShowNewVehicleForm(false);
    setDeployedSearch("");
  };

  const handleClose = () => {
    if (submitting) return;
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const incomingItems = Object.entries(incomingStatusMap).map(
      ([vehicleId, newStatus]) => ({
        vehicleId,
        newStatus,
      })
    );

    const payload = {
      operationType,
      partyType,
      partyName: partyType === "Vendor" ? partyName : "",
      partyPhone: partyType === "Vendor" ? partyPhone : "",
      operationDate: todayDate,
      outgoingVehicleIds:
        operationType === "Deployment" || operationType === "Exchange"
          ? outgoingIds
          : [],
      incomingItems:
        operationType === "Return" ||
        operationType === "Recovery" ||
        operationType === "Exchange"
          ? incomingItems
          : [],
      newIncomingVehicles:
        operationType === "Return" || operationType === "Recovery"
          ? newIncomingVehicles.map((item) => ({
              vehicleNo: item.vehicleNo,
              chassisNo: item.chassisNo,
              newStatus: item.newStatus,
            }))
          : [],
    };

    setSubmitting(true);
    try {
      const response = await fetch("/api/daily-operations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        toast.error(
          "Could not save operation",
          data.error ?? "Please verify the submitted details."
        );
        setSubmitting(false);
        return;
      }

      toast.success(
        `${operationType} Recorded`,
        `${operationType} saved and Vehicle Management updated.`
      );
      setSubmitting(false);
      onSaved();
      onClose();
    } catch {
      toast.error("Network Error", "Unable to reach server. Please retry.");
      setSubmitting(false);
    }
  };

  const showIncomingSection =
    operationType === "Return" ||
    operationType === "Recovery" ||
    operationType === "Exchange";
  const showOutgoingSection =
    operationType === "Deployment" || operationType === "Exchange";
  const isBulkVendorDeployment =
    operationType === "Deployment" && partyType === "Vendor";
  const canQuickRegisterNewVehicle =
    operationType === "Return" || operationType === "Recovery";

  const totalIncomingSelectedCount =
    selectedIncomingVehicles.length + newIncomingVehicles.length;

  const formattedTodayDate = new Date(`${todayDate}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );

  return (
    <FormModal
      open={open}
      titleId="daily-op-modal-title"
      title="Record Daily Operation"
      subtitle="Deployment allots RFD vehicles; Return, Recovery, and Exchange update Vehicle Management automatically."
      maxWidthClassName="max-w-xl"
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
                <span>Saving...</span>
              </>
            ) : (
              <span>Save {operationType}</span>
            )}
          </button>
        </>
      }
    >
      {/* Hub & Today Date */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#374151]">
            Hub (Auto-assigned)
          </span>
          <div className="flex h-9 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] px-3 text-sm font-medium text-[#374151]">
            <Building2 className="h-4 w-4 shrink-0 text-[#166B5B]" />
            <span className="truncate">{userHubName || "No hub assigned"}</span>
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#374151]">
            Operation Date (Today)
          </span>
          <div className="flex h-9 items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F3F4F6] px-3 text-sm font-medium text-[#374151]">
            <Calendar className="h-4 w-4 shrink-0 text-[#166B5B]" />
            <span className="truncate">{formattedTodayDate}</span>
          </div>
        </div>
      </div>

      {/* Operation Type Custom Checkbox Tabs */}
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#374151]">
          Operation Type
        </span>
        <div
          role="radiogroup"
          aria-label="Operation type"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {OPERATION_TYPES.map((typeOption) => {
            const isSelected = operationType === typeOption;
            return (
              <button
                key={typeOption}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleOperationTypeChange(typeOption)}
                className={`flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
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
                <span className="truncate">{typeOption}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Party Type Custom Checkbox Tabs */}
      <div>
        <span className="mb-1.5 block text-xs font-semibold text-[#374151]">
          Party / Channel
        </span>
        <div
          role="radiogroup"
          aria-label="Party type"
          className={`grid gap-2 ${
            allowedParties.length === 2 ? "grid-cols-2" : "grid-cols-3"
          }`}
        >
          {allowedParties.map((partyOption) => {
            const isSelected = partyType === partyOption;
            return (
              <button
                key={partyOption}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handlePartyTypeChange(partyOption)}
                className={`flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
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
                <span className="truncate">
                  {partyOption === "Vendor" && operationType === "Deployment"
                    ? "Vendor (Bulk)"
                    : partyOption}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Vendor Name & Phone (Shown ONLY when Vendor is selected) */}
      {partyType === "Vendor" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="op-vendor-name"
              className="mb-1.5 block text-xs font-semibold text-[#374151]"
            >
              Vendor Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                id="op-vendor-name"
                type="text"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="e.g. FastFleet Logistics"
                className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-3 pl-9 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="op-vendor-phone"
              className="mb-1.5 block text-xs font-semibold text-[#374151]"
            >
              Vendor Phone No. (Optional)
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                id="op-vendor-phone"
                type="tel"
                value={partyPhone}
                onChange={(e) => setPartyPhone(e.target.value)}
                placeholder="9811024510"
                className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] pr-3 pl-9 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* Incoming Vehicles (Return / Recovery / Exchange In) */}
      {showIncomingSection && (
        <div className="space-y-2.5 rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1F2937]">
              {operationType === "Exchange"
                ? "1. Returning Vehicle (Search Deployed Vehicle)"
                : `Select or Add Vehicles (${totalIncomingSelectedCount} selected)`}
            </span>
          </div>

          {/* Selected Existing + New Incoming Vehicles */}
          {(selectedIncomingVehicles.length > 0 ||
            newIncomingVehicles.length > 0) && (
            <div className="space-y-2">
              {selectedIncomingVehicles.map(({ vehicle, status }) => (
                <div
                  key={vehicle.id}
                  className="rounded-md border border-[#166B5B] bg-white p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#1F2937]">
                        {vehicle.vehicleNo || "Pending Plate"} ·{" "}
                        <span className="font-medium text-[#4B5563]">
                          {vehicle.chassisNo}
                        </span>
                      </p>
                      {vehicle.activeAssignment && (
                        <p className="truncate text-[11px] text-[#6B7280]">
                          Deployed to {vehicle.activeAssignment.partyType}
                          {vehicle.activeAssignment.partyName
                            ? `: ${vehicle.activeAssignment.partyName}`
                            : ""}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleIncomingVehicle(vehicle)}
                      aria-label="Remove selected vehicle"
                      className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-2 border-t border-[#E5E7EB] pt-2">
                    <span className="mb-1 block text-[11px] font-medium text-[#6B7280]">
                      Updated Condition Status:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {VEHICLE_STATUSES.map((statusOption) => {
                        const active = status === statusOption;
                        const pillStyle =
                          RETURN_STATUS_PILL_STYLES[statusOption];
                        return (
                          <button
                            key={statusOption}
                            type="button"
                            onClick={() =>
                              setIncomingVehicleStatus(vehicle.id, statusOption)
                            }
                            className={`cursor-pointer rounded border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                              active ? pillStyle.active : pillStyle.inactive
                            }`}
                          >
                            {statusOption}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}

              {newIncomingVehicles.map((entry) => (
                <div
                  key={entry.tempId}
                  className="rounded-md border border-[#166B5B] bg-white p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#1F2937]">
                        {entry.vehicleNo || "Pending Plate"} ·{" "}
                        <span className="font-medium text-[#4B5563]">
                          {entry.chassisNo}
                        </span>{" "}
                        <span className="ml-1 rounded border border-[#B7DBD2] bg-[#E8F3F0] px-1.5 py-0.5 text-[10px] font-semibold text-[#166B5B]">
                          New Vehicle
                        </span>
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#6B7280]">
                        Will be added to Vehicle Management with status:{" "}
                        <span className="font-semibold text-[#1F2937]">
                          {entry.newStatus}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setNewIncomingVehicles((prev) =>
                          prev.filter((item) => item.tempId !== entry.tempId)
                        )
                      }
                      aria-label="Remove new vehicle"
                      className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#1F2937]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="text"
              value={deployedSearch}
              onChange={(e) => {
                setDeployedSearch(e.target.value);
                setShowNewVehicleForm(false);
              }}
              placeholder="Search Vehicle No. or Chassis No..."
              className="h-8 w-full rounded-md border border-[#E5E7EB] bg-white pr-3 pl-8 text-xs text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:outline-none"
            />
          </div>

          {/* Search Results (Only visible after user searches) */}
          {!trimmedDeployedSearch ? (
            <p className="py-2 text-center text-[11px] text-[#6B7280]">
              Type Vehicle No. or Chassis No. above to search deployed vehicles.
            </p>
          ) : (
            <div className="space-y-2">
              {filteredDeployedVehicles.length > 0 && (
                <div className="max-h-36 space-y-1.5 overflow-y-auto pr-0.5">
                  {filteredDeployedVehicles.map((vehicle) => {
                    const isSelected = Boolean(incomingStatusMap[vehicle.id]);
                    return (
                      <button
                        key={vehicle.id}
                        type="button"
                        onClick={() => {
                          toggleIncomingVehicle(vehicle);
                          setDeployedSearch("");
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors ${
                          isSelected
                            ? "border-[#166B5B] bg-[#E8F3F0]/60"
                            : "border-[#E5E7EB] bg-white hover:bg-[#F9FAFB]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              isSelected
                                ? "border-[#166B5B] bg-[#166B5B] text-white"
                                : "border-[#D1D5DB] bg-white"
                            }`}
                          >
                            {isSelected && <Check className="h-3 w-3" />}
                          </span>
                          <span className="truncate text-xs font-semibold text-[#1F2937]">
                            {vehicle.vehicleNo || "Pending Plate"} ·{" "}
                            <span className="font-medium text-[#4B5563]">
                              {vehicle.chassisNo}
                            </span>
                          </span>
                        </div>
                        {vehicle.activeAssignment && (
                          <span className="max-w-[42%] shrink-0 truncate text-[11px] text-[#6B7280]">
                            {vehicle.activeAssignment.partyType}
                            {vehicle.activeAssignment.partyName
                              ? `: ${vehicle.activeAssignment.partyName}`
                              : ""}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredDeployedVehicles.length === 0 && (
                <p className="py-1 text-center text-xs text-[#6B7280]">
                  No deployed vehicle matched &quot;{deployedSearch.trim()}&quot;.
                </p>
              )}

              {/* Quick Add to Vehicle Collection inside Return / Recovery */}
              {canQuickRegisterNewVehicle && !showNewVehicleForm && (
                <button
                  type="button"
                  onClick={handleOpenNewVehiclePanel}
                  className="flex w-full cursor-pointer flex-wrap items-center justify-center gap-1.5 rounded-md border border-dashed border-[#166B5B] bg-[#E8F3F0]/60 px-3 py-2 text-center text-xs font-semibold break-words text-[#166B5B] hover:bg-[#E8F3F0]"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Vehicle not in list? Add &amp; {operationType} &quot;
                    {deployedSearch.trim().toUpperCase()}&quot;
                  </span>
                </button>
              )}

              {canQuickRegisterNewVehicle && showNewVehicleForm && (
                <div className="space-y-2.5 rounded-md border border-[#B7DBD2] bg-white p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#166B5B]">
                      Register New Vehicle &amp; {operationType}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowNewVehicleForm(false)}
                      className="cursor-pointer text-xs text-[#6B7280] hover:text-[#1F2937]"
                    >
                      Cancel
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#374151]">
                        Vehicle No. (Optional)
                      </label>
                      <div className="relative">
                        <Truck className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
                        <input
                          type="text"
                          value={newVehicleNo}
                          onChange={(e) =>
                            setNewVehicleNo(e.target.value.toUpperCase())
                          }
                          placeholder="e.g. UP16AB1234"
                          className="h-8 w-full rounded-md border border-[#E5E7EB] bg-[#F7F9FA] pr-2.5 pl-8 text-xs text-[#1F2937] uppercase focus:border-[#166B5B] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold text-[#374151]">
                        Chassis No.
                      </label>
                      <div className="relative">
                        <Hash className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
                        <input
                          type="text"
                          value={newChassisNo}
                          onChange={(e) =>
                            setNewChassisNo(e.target.value.toUpperCase())
                          }
                          placeholder="Required"
                          className="h-8 w-full rounded-md border border-[#E5E7EB] bg-[#F7F9FA] pr-2.5 pl-8 text-xs text-[#1F2937] uppercase focus:border-[#166B5B] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="mb-1 block text-[11px] font-semibold text-[#374151]">
                      Condition Status
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {VEHICLE_STATUSES.map((statusOption) => {
                        const active = newVehicleStatus === statusOption;
                        const pillStyle =
                          RETURN_STATUS_PILL_STYLES[statusOption];
                        return (
                          <button
                            key={statusOption}
                            type="button"
                            onClick={() => setNewVehicleStatus(statusOption)}
                            className={`cursor-pointer rounded border px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                              active ? pillStyle.active : pillStyle.inactive
                            }`}
                          >
                            {statusOption}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddNewVehicleToReturnList}
                    className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#166B5B] px-3 text-xs font-semibold text-white hover:bg-[#115447]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Vehicle to {operationType} List</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Outgoing RFD Vehicles (Deployment / Exchange Out) */}
      {showOutgoingSection && (
        <div className="space-y-2.5 rounded-lg border border-[#E5E7EB] bg-[#F7F9FA] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1F2937]">
              {operationType === "Exchange"
                ? "2. Replacement RFD Vehicle (Search Hub Stock)"
                : isBulkVendorDeployment
                  ? `Select RFD Vehicles to Deploy (${outgoingIds.length} selected)`
                  : "Select 1 RFD Vehicle to Deploy"}
            </span>

            {isBulkVendorDeployment && outgoingIds.length > 0 && (
              <button
                type="button"
                onClick={() => setOutgoingIds([])}
                className="cursor-pointer rounded border border-[#E5E7EB] bg-white px-2 py-0.5 text-[11px] font-medium text-[#4B5563] hover:bg-[#F3F4F6]"
              >
                Clear ({outgoingIds.length})
              </button>
            )}
          </div>

          {/* Selected Outgoing Vehicles */}
          {selectedOutgoingVehicles.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedOutgoingVehicles.map((vehicle) => (
                <span
                  key={vehicle.id}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#B7DBD2] bg-white px-2 py-1 text-xs font-semibold text-[#166B5B]"
                >
                  <span>
                    {vehicle.vehicleNo || vehicle.chassisNo}
                    {vehicle.vehicleNo ? ` (${vehicle.chassisNo})` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleOutgoingVehicle(vehicle.id)}
                    aria-label="Remove selected RFD vehicle"
                    className="cursor-pointer text-[#6B7280] hover:text-[#1F2937]"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Search Input */}
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="text"
              value={availableSearch}
              onChange={(e) => setAvailableSearch(e.target.value)}
              placeholder="Search RFD vehicle by Vehicle No. or Chassis No..."
              className="h-8 w-full rounded-md border border-[#E5E7EB] bg-white pr-3 pl-8 text-xs text-[#1F2937] placeholder:text-[#9CA3AF] focus:border-[#166B5B] focus:outline-none"
            />
          </div>

          {/* Search Results (Only visible after user searches) */}
          {!trimmedAvailableSearch ? (
            <p className="py-2 text-center text-[11px] text-[#6B7280]">
              Type Vehicle No. or Chassis No. above to search RFD vehicles.
            </p>
          ) : filteredAvailableVehicles.length === 0 ? (
            <p className="py-2 text-center text-xs text-[#6B7280]">
              No RFD vehicle matched &quot;{availableSearch.trim()}&quot;.
            </p>
          ) : (
            <div className="space-y-1.5">
              {isBulkVendorDeployment &&
                filteredAvailableVehicles.length > 1 && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleAddAllMatchedAvailable}
                      className="cursor-pointer rounded border border-[#B7DBD2] bg-[#E8F3F0] px-2 py-0.5 text-[11px] font-semibold text-[#166B5B] hover:bg-[#d7ebe5]"
                    >
                      Select All Matched ({filteredAvailableVehicles.length})
                    </button>
                  </div>
                )}

              <div className="max-h-36 space-y-1.5 overflow-y-auto pr-0.5">
                {filteredAvailableVehicles.map((vehicle) => {
                  const isSelected = outgoingIds.includes(vehicle.id);
                  return (
                    <button
                      key={vehicle.id}
                      type="button"
                      onClick={() => {
                        toggleOutgoingVehicle(vehicle.id);
                        if (!isBulkVendorDeployment) {
                          setAvailableSearch("");
                        }
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-left transition-colors ${
                        isSelected
                          ? "border-[#166B5B] bg-[#E8F3F0]/60"
                          : "border-[#E5E7EB] bg-white hover:bg-[#F9FAFB]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            isSelected
                              ? "border-[#166B5B] bg-[#166B5B] text-white"
                              : "border-[#D1D5DB] bg-white"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </span>
                        <span className="truncate text-xs font-semibold text-[#1F2937]">
                          {vehicle.vehicleNo || "Pending Plate"} ·{" "}
                          <span className="font-medium text-[#4B5563]">
                            {vehicle.chassisNo}
                          </span>
                        </span>
                      </div>
                      <span className="shrink-0 rounded border border-[#A7F3D0] bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-semibold text-[#065F46]">
                        {vehicle.status}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </FormModal>
  );
}
