"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, Loader2, MapPin, Pencil, Plus, RefreshCw } from "lucide-react";
import { ConfirmStatusModal } from "@/components/dashboard/ConfirmStatusModal";
import { CreateHubModal } from "@/components/dashboard/CreateHubModal";
import { useDashboardSearch } from "@/components/dashboard/DashboardShell";
import { useToast } from "@/components/ui/ToastProvider";
import type {
  HubCreatorRole,
  HubRecord,
  HubStatus,
} from "@/lib/validations/hub";

const STATUS_BADGE_STYLES: Record<HubStatus, string> = {
  Active: "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]",
  Inactive: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
};

const CREATOR_ROLE_STYLES: Record<HubCreatorRole, string> = {
  "Super Admin": "border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]",
  Admin: "border-[#E5E7EB] bg-[#F3F4F6] text-[#374151]",
};

export function HubsPage() {
  const searchQuery = useDashboardSearch();
  const toast = useToast();
  const [hubs, setHubs] = useState<HubRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"All" | HubStatus>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHub, setEditingHub] = useState<HubRecord | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<HubRecord | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadHubs = useCallback(async () => {
    try {
      const response = await fetch("/api/hubs");
      const data = (await response.json().catch(() => ({}))) as {
        hubs?: HubRecord[];
        error?: string;
      };

      if (!response.ok) {
        toast.error("Load Failed", data.error ?? "Unable to fetch hubs.");
        setLoading(false);
        return;
      }

      setHubs(data.hubs ?? []);
    } catch {
      toast.error("Network Error", "Unable to load hub records.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const handleRefresh = () => {
    setLoading(true);
    void loadHubs();
  };

  useEffect(() => {
    let active = true;
    fetch("/api/hubs")
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          hubs?: HubRecord[];
          error?: string;
        };
        if (!active) return;
        if (!response.ok) {
          toast.error("Load Failed", data.error ?? "Unable to fetch hubs.");
          return;
        }
        setHubs(data.hubs ?? []);
      })
      .catch(() => {
        if (active) {
          toast.error("Network Error", "Unable to load hub records.");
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

  const filteredHubs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return hubs.filter((item) => {
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      const matchesSearch =
        !q ||
        item.hubName.toLowerCase().includes(q) ||
        item.hubLocation.toLowerCase().includes(q) ||
        item.createdByName.toLowerCase().includes(q) ||
        item.createdByRole.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [hubs, statusFilter, searchQuery]);

  const handleOpenCreate = () => {
    setEditingHub(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (hub: HubRecord) => {
    setEditingHub(hub);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingHub(null);
  };

  const handleHubSaved = (saved: HubRecord, isEdit: boolean) => {
    if (isEdit) {
      setHubs((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      );
    } else {
      setHubs((prev) => [saved, ...prev]);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!confirmTarget) return;

    const nextStatus: HubStatus =
      confirmTarget.status === "Active" ? "Inactive" : "Active";
    setUpdatingStatus(true);

    try {
      const response = await fetch(`/api/hubs/${confirmTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        hub?: HubRecord;
        error?: string;
      };

      if (!response.ok || !data.hub) {
        toast.error("Update Failed", data.error ?? "Unable to update status.");
        setUpdatingStatus(false);
        return;
      }

      setHubs((prev) =>
        prev.map((item) => (item.id === confirmTarget.id ? data.hub! : item))
      );
      toast.success(
        "Status Updated",
        `${confirmTarget.hubName} is now ${nextStatus}.`
      );
      setConfirmTarget(null);
    } catch {
      toast.error("Network Error", "Unable to update hub status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const pendingNextStatus: HubStatus =
    confirmTarget?.status === "Active" ? "Inactive" : "Active";

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[#E5E7EB] bg-white">
        {/* Header Bar */}
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] px-4 py-3.5 sm:px-5 sm:py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-[#1F2937]">
                Hub Directory
              </h2>
              <p className="truncate text-xs text-[#6B7280]">
                Manage operational hubs and locations in MongoDB
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
              {(["All", "Active", "Inactive"] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`shrink-0 cursor-pointer rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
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
                aria-label="Refresh hub list"
                title="Refresh"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F7F9FA] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
              </button>

              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#166B5B] px-3 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#115447] sm:flex-initial"
              >
                <Plus className="h-3.5 w-3.5" />
                Create Hub
              </button>
            </div>
          </div>
        </div>

        {/* Table Format Across All Devices */}
        <div className="no-scrollbar overflow-x-auto touch-pan-x">
          <table className="w-full min-w-[780px] border-collapse text-left whitespace-nowrap">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F7F9FA] text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                <th className="px-5 py-3">Hub Name</th>
                <th className="px-4 py-3">Hub Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created By</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-sm">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-xs text-[#6B7280]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#166B5B]" />
                      Loading hub records...
                    </span>
                  </td>
                </tr>
              ) : filteredHubs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-12 text-center text-xs text-[#6B7280]"
                  >
                    No hub records found. Click &quot;Create Hub&quot; to add
                    one.
                  </td>
                </tr>
              ) : (
                filteredHubs.map((hub) => (
                  <tr
                    key={hub.id}
                    className="transition-colors hover:bg-[#F7F9FA]"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#1F2937]">
                      {hub.hubName}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#4B5563]">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                        <span>{hub.hubLocation}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                          STATUS_BADGE_STYLES[hub.status]
                        }`}
                      >
                        {hub.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <span className="text-xs font-medium text-[#1F2937]">
                          {hub.createdByName}
                        </span>
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            CREATOR_ROLE_STYLES[hub.createdByRole]
                          }`}
                        >
                          {hub.createdByRole}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                      {new Date(hub.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(hub)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:border-[#166B5B] hover:text-[#166B5B]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(hub)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:border-[#166B5B] hover:text-[#166B5B]"
                        >
                          {hub.status === "Active"
                            ? "Set Inactive"
                            : "Set Active"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <CreateHubModal
          key={editingHub?.id ?? "create"}
          open={modalOpen}
          editingHub={editingHub}
          onClose={handleCloseModal}
          onSaved={handleHubSaved}
        />
      )}

      <ConfirmStatusModal
        open={Boolean(confirmTarget)}
        title={
          pendingNextStatus === "Inactive"
            ? "Set Hub Inactive?"
            : "Activate Hub?"
        }
        description={
          confirmTarget
            ? pendingNextStatus === "Inactive"
              ? `${confirmTarget.hubName} (${confirmTarget.hubLocation}) will be marked Inactive.`
              : `${confirmTarget.hubName} (${confirmTarget.hubLocation}) will be marked Active.`
            : ""
        }
        confirmLabel={
          pendingNextStatus === "Inactive" ? "Yes, Set Inactive" : "Yes, Activate"
        }
        variant={pendingNextStatus === "Inactive" ? "danger" : "primary"}
        loading={updatingStatus}
        onCancel={() => {
          if (!updatingStatus) setConfirmTarget(null);
        }}
        onConfirm={() => void handleConfirmToggleStatus()}
      />
    </div>
  );
}
