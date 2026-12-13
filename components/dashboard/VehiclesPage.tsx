"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, Loader2, Pencil, Plus, RefreshCw, Truck } from "lucide-react";
import { CreateVehicleModal } from "@/components/dashboard/CreateVehicleModal";
import { useDashboardSearch } from "@/components/dashboard/DashboardShell";
import { useToast } from "@/components/ui/ToastProvider";
import {
  VEHICLE_STATUSES,
  type VehicleCreatorRole,
  type VehicleRecord,
  type VehicleStatus,
} from "@/lib/validations/vehicle";

interface VehiclesPageProps {
  canManage: boolean;
  userHubName: string;
}

const STATUS_BADGE_STYLES: Record<VehicleStatus, string> = {
  RFD: "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]",
  "RFD without Battery": "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  "Without No Plate": "border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]",
  Down: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
};

const CREATOR_ROLE_STYLES: Record<VehicleCreatorRole, string> = {
  "Hub Manager": "border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]",
  "Hub Operator": "border-[#E5E7EB] bg-[#F3F4F6] text-[#374151]",
};

export function VehiclesPage({ canManage, userHubName }: VehiclesPageProps) {
  const searchQuery = useDashboardSearch();
  const toast = useToast();
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"All" | VehicleStatus>(
    "All"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<VehicleRecord | null>(
    null
  );

  const loadVehicles = useCallback(async () => {
    try {
      const response = await fetch("/api/vehicles");
      const data = (await response.json().catch(() => ({}))) as {
        vehicles?: VehicleRecord[];
        error?: string;
      };

      if (!response.ok) {
        toast.error(
          "Load Failed",
          data.error ?? "Unable to fetch vehicle records."
        );
        setLoading(false);
        return;
      }

      setVehicles(data.vehicles ?? []);
    } catch {
      toast.error("Network Error", "Unable to load vehicle records.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const handleRefresh = () => {
    setLoading(true);
    void loadVehicles();
  };

  useEffect(() => {
    let active = true;
    fetch("/api/vehicles")
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          vehicles?: VehicleRecord[];
          error?: string;
        };
        if (!active) return;
        if (!response.ok) {
          toast.error(
            "Load Failed",
            data.error ?? "Unable to fetch vehicle records."
          );
          return;
        }
        setVehicles(data.vehicles ?? []);
      })
      .catch(() => {
        if (active) {
          toast.error("Network Error", "Unable to load vehicle records.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [toast]);

  const filteredVehicles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vehicles.filter((item) => {
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      const matchesSearch =
        !q ||
        item.vehicleNo.toLowerCase().includes(q) ||
        item.chassisNo.toLowerCase().includes(q) ||
        item.hubName.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q) ||
        item.createdByName.toLowerCase().includes(q) ||
        item.createdByRole.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [vehicles, statusFilter, searchQuery]);

  const handleOpenCreate = () => {
    setEditingVehicle(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (vehicle: VehicleRecord) => {
    setEditingVehicle(vehicle);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingVehicle(null);
  };

  const handleVehicleSaved = (saved: VehicleRecord, isEdit: boolean) => {
    if (isEdit) {
      setVehicles((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      );
    } else {
      setVehicles((prev) => [saved, ...prev]);
    }
  };

  const totalColumns = canManage ? 7 : 6;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[#E5E7EB] bg-white">
        {/* Header Bar */}
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] px-4 py-3.5 sm:px-5 sm:py-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]">
              <Truck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-[#1F2937]">
                Vehicle Directory
              </h2>
              <p className="truncate text-xs text-[#6B7280]">
                {canManage
                  ? userHubName
                    ? `Manage fleet vehicles for ${userHubName}`
                    : "Manage fleet vehicles in MongoDB"
                  : "View fleet vehicles across all operational hubs"}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              {(["All", ...VEHICLE_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`shrink-0 cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    statusFilter === status
                      ? "border-[#166B5B] bg-[#166B5B] text-white"
                      : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F7F9FA]"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                aria-label="Refresh vehicle list"
                title="Refresh"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F7F9FA] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
              </button>

              {canManage && (
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#166B5B] px-3 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#115447] sm:flex-initial"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Vehicle
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Table Format Across All Devices */}
        <div className="no-scrollbar overflow-x-auto touch-pan-x">
          <table className="w-full min-w-[880px] border-collapse text-left whitespace-nowrap">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F7F9FA] text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                <th className="px-5 py-3">Vehicle No.</th>
                <th className="px-4 py-3">Chassis No.</th>
                <th className="px-4 py-3">Hub</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created By</th>
                <th className="px-4 py-3">Created</th>
                {canManage && <th className="px-5 py-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-sm">
              {loading ? (
                <tr>
                  <td
                    colSpan={totalColumns}
                    className="px-5 py-12 text-center text-xs text-[#6B7280]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#166B5B]" />
                      Loading vehicle records...
                    </span>
                  </td>
                </tr>
              ) : filteredVehicles.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalColumns}
                    className="px-5 py-12 text-center text-xs text-[#6B7280]"
                  >
                    {canManage
                      ? 'No vehicle records found. Click "Add Vehicle" to add one.'
                      : "No vehicle records found."}
                  </td>
                </tr>
              ) : (
                filteredVehicles.map((vehicle) => (
                  <tr
                    key={vehicle.id}
                    className="transition-colors hover:bg-[#F7F9FA]"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#1F2937]">
                      {vehicle.vehicleNo || (
                        <span className="font-medium text-[#9CA3AF]">
                          Pending Plate
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#374151]">
                      {vehicle.chassisNo}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#1F2937]">
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                        <span>{vehicle.hubName || "Unassigned"}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                          STATUS_BADGE_STYLES[vehicle.status]
                        }`}
                      >
                        {vehicle.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <span className="text-xs font-medium text-[#1F2937]">
                          {vehicle.createdByName}
                        </span>
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            CREATOR_ROLE_STYLES[vehicle.createdByRole]
                          }`}
                        >
                          {vehicle.createdByRole}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                      {new Date(vehicle.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    {canManage && (
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(vehicle)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:border-[#166B5B] hover:text-[#166B5B]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {canManage && modalOpen && (
        <CreateVehicleModal
          key={editingVehicle?.id ?? "create"}
          open={modalOpen}
          editingVehicle={editingVehicle}
          userHubName={userHubName}
          onClose={handleCloseModal}
          onSaved={handleVehicleSaved}
        />
      )}
    </div>
  );
}
