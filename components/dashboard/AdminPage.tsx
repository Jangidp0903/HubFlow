"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Pencil, Plus, RefreshCw, ShieldCheck } from "lucide-react";
import { ConfirmStatusModal } from "@/components/dashboard/ConfirmStatusModal";
import { CreateAdminModal } from "@/components/dashboard/CreateAdminModal";
import { useDashboardSearch } from "@/components/dashboard/DashboardShell";
import { useToast } from "@/components/ui/ToastProvider";
import type { AdminRecord, AdminStatus } from "@/lib/validations/admin";

const STATUS_BADGE_STYLES: Record<AdminStatus, string> = {
  Active: "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]",
  Inactive: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
};

export function AdminPage() {
  const searchQuery = useDashboardSearch();
  const toast = useToast();
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"All" | AdminStatus>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState<AdminRecord | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<AdminRecord | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadAdmins = useCallback(async () => {
    try {
      const response = await fetch("/api/admins");
      const data = (await response.json().catch(() => ({}))) as {
        admins?: AdminRecord[];
        error?: string;
      };

      if (!response.ok) {
        toast.error("Load Failed", data.error ?? "Unable to fetch admins.");
        setLoading(false);
        return;
      }

      setAdmins(data.admins ?? []);
    } catch {
      toast.error("Network Error", "Unable to load admin records.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const handleRefresh = () => {
    setLoading(true);
    void loadAdmins();
  };

  useEffect(() => {
    let active = true;
    fetch("/api/admins")
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          admins?: AdminRecord[];
          error?: string;
        };
        if (!active) return;
        if (!response.ok) {
          toast.error("Load Failed", data.error ?? "Unable to fetch admins.");
          return;
        }
        setAdmins(data.admins ?? []);
      })
      .catch(() => {
        if (active) {
          toast.error("Network Error", "Unable to load admin records.");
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

  const filteredAdmins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return admins.filter((item) => {
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [admins, statusFilter, searchQuery]);

  const handleOpenCreate = () => {
    setEditingAdmin(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (admin: AdminRecord) => {
    setEditingAdmin(admin);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingAdmin(null);
  };

  const handleAdminSaved = (saved: AdminRecord, isEdit: boolean) => {
    if (isEdit) {
      setAdmins((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      );
    } else {
      setAdmins((prev) => [saved, ...prev]);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!confirmTarget) return;

    const nextStatus: AdminStatus =
      confirmTarget.status === "Active" ? "Inactive" : "Active";
    setUpdatingStatus(true);

    try {
      const response = await fetch(`/api/admins/${confirmTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        admin?: AdminRecord;
        error?: string;
      };

      if (!response.ok || !data.admin) {
        toast.error("Update Failed", data.error ?? "Unable to update status.");
        setUpdatingStatus(false);
        return;
      }

      setAdmins((prev) =>
        prev.map((item) => (item.id === confirmTarget.id ? data.admin! : item))
      );
      toast.success(
        "Status Updated",
        `${confirmTarget.name} is now ${nextStatus}.`
      );
      setConfirmTarget(null);
    } catch {
      toast.error("Network Error", "Unable to update admin status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const pendingNextStatus: AdminStatus =
    confirmTarget?.status === "Active" ? "Inactive" : "Active";

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[#E5E7EB] bg-white">
        {/* Header Bar */}
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] px-4 py-3.5 sm:px-5 sm:py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-[#1F2937]">
                Admin Directory
              </h2>
              <p className="truncate text-xs text-[#6B7280]">
                Manage admin accounts in MongoDB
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
                aria-label="Refresh admin list"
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
                Create Admin
              </button>
            </div>
          </div>
        </div>

        {/* Table Format Across All Devices */}
        <div className="no-scrollbar overflow-x-auto touch-pan-x">
          <table className="w-full min-w-[780px] border-collapse text-left whitespace-nowrap">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F7F9FA] text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                <th className="px-5 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone No</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] text-sm">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-xs text-[#6B7280]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#166B5B]" />
                      Loading admin records...
                    </span>
                  </td>
                </tr>
              ) : filteredAdmins.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-xs text-[#6B7280]"
                  >
                    No admin records found. Click &quot;Create Admin&quot; to
                    add one.
                  </td>
                </tr>
              ) : (
                filteredAdmins.map((admin) => (
                  <tr
                    key={admin.id}
                    className="transition-colors hover:bg-[#F7F9FA]"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#1F2937]">
                      {admin.name}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#4B5563]">
                      {admin.email}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#1F2937]">
                      {admin.phone}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#374151]">
                      {admin.role}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                          STATUS_BADGE_STYLES[admin.status]
                        }`}
                      >
                        {admin.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                      {new Date(admin.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(admin)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:border-[#166B5B] hover:text-[#166B5B]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(admin)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:border-[#166B5B] hover:text-[#166B5B]"
                        >
                          {admin.status === "Active"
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
        <CreateAdminModal
          key={editingAdmin?.id ?? "create"}
          open={modalOpen}
          editingAdmin={editingAdmin}
          onClose={handleCloseModal}
          onSaved={handleAdminSaved}
        />
      )}

      <ConfirmStatusModal
        open={Boolean(confirmTarget)}
        title={
          pendingNextStatus === "Inactive"
            ? "Set Admin Inactive?"
            : "Activate Admin Account?"
        }
        description={
          confirmTarget
            ? pendingNextStatus === "Inactive"
              ? `${confirmTarget.name} (${confirmTarget.email}) will not be able to sign in while Inactive.`
              : `${confirmTarget.name} (${confirmTarget.email}) will be able to sign in to HubFlow again.`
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
