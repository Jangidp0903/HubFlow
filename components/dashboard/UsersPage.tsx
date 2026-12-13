"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Building2, Loader2, Pencil, Plus, RefreshCw, Users } from "lucide-react";
import { ConfirmStatusModal } from "@/components/dashboard/ConfirmStatusModal";
import { CreateUserModal } from "@/components/dashboard/CreateUserModal";
import { useDashboardSearch } from "@/components/dashboard/DashboardShell";
import { useToast } from "@/components/ui/ToastProvider";
import type { HubRecord } from "@/lib/validations/hub";
import type {
  UserCreatorRole,
  UserRecord,
  UserRole,
  UserStatus,
} from "@/lib/validations/user";

const STATUS_BADGE_STYLES: Record<UserStatus, string> = {
  Active: "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]",
  Inactive: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
};

const ROLE_BADGE_STYLES: Record<UserRole, string> = {
  "Hub Manager": "border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]",
  "Hub Operator": "border-[#E5E7EB] bg-[#F3F4F6] text-[#374151]",
};

const CREATOR_ROLE_STYLES: Record<UserCreatorRole, string> = {
  "Super Admin": "border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]",
  Admin: "border-[#E5E7EB] bg-[#F3F4F6] text-[#374151]",
};

export function UsersPage() {
  const searchQuery = useDashboardSearch();
  const toast = useToast();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [hubs, setHubs] = useState<HubRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"All" | UserStatus>("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<UserRecord | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [usersResponse, hubsResponse] = await Promise.all([
        fetch("/api/users"),
        fetch("/api/hubs"),
      ]);

      const usersData = (await usersResponse.json().catch(() => ({}))) as {
        users?: UserRecord[];
        error?: string;
      };
      const hubsData = (await hubsResponse.json().catch(() => ({}))) as {
        hubs?: HubRecord[];
        error?: string;
      };

      if (!usersResponse.ok) {
        toast.error("Load Failed", usersData.error ?? "Unable to fetch users.");
        setLoading(false);
        return;
      }

      setUsers(usersData.users ?? []);
      if (hubsResponse.ok) {
        setHubs(hubsData.hubs ?? []);
      }
    } catch {
      toast.error("Network Error", "Unable to load user records.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const handleRefresh = () => {
    setLoading(true);
    void loadData();
  };

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/users"), fetch("/api/hubs")])
      .then(async ([usersResponse, hubsResponse]) => {
        const usersData = (await usersResponse.json().catch(() => ({}))) as {
          users?: UserRecord[];
          error?: string;
        };
        const hubsData = (await hubsResponse.json().catch(() => ({}))) as {
          hubs?: HubRecord[];
        };
        if (!active) return;
        if (!usersResponse.ok) {
          toast.error("Load Failed", usersData.error ?? "Unable to fetch users.");
          return;
        }
        setUsers(usersData.users ?? []);
        if (hubsResponse.ok) {
          setHubs(hubsData.hubs ?? []);
        }
      })
      .catch(() => {
        if (active) {
          toast.error("Network Error", "Unable to load user records.");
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

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((item) => {
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.hubName.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q) ||
        item.createdByName.toLowerCase().includes(q) ||
        item.createdByRole.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [users, statusFilter, searchQuery]);

  const handleOpenCreate = () => {
    setEditingUser(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (user: UserRecord) => {
    setEditingUser(user);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingUser(null);
  };

  const handleUserSaved = (saved: UserRecord, isEdit: boolean) => {
    if (isEdit) {
      setUsers((prev) =>
        prev.map((item) => (item.id === saved.id ? saved : item))
      );
    } else {
      setUsers((prev) => [saved, ...prev]);
    }
  };

  const handleConfirmToggleStatus = async () => {
    if (!confirmTarget) return;

    const nextStatus: UserStatus =
      confirmTarget.status === "Active" ? "Inactive" : "Active";
    setUpdatingStatus(true);

    try {
      const response = await fetch(`/api/users/${confirmTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        user?: UserRecord;
        error?: string;
      };

      if (!response.ok || !data.user) {
        toast.error("Update Failed", data.error ?? "Unable to update status.");
        setUpdatingStatus(false);
        return;
      }

      setUsers((prev) =>
        prev.map((item) => (item.id === confirmTarget.id ? data.user! : item))
      );
      toast.success(
        "Status Updated",
        `${confirmTarget.name} is now ${nextStatus}.`
      );
      setConfirmTarget(null);
    } catch {
      toast.error("Network Error", "Unable to update user status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const pendingNextStatus: UserStatus =
    confirmTarget?.status === "Active" ? "Inactive" : "Active";

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[#E5E7EB] bg-white">
        {/* Header Bar */}
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] px-4 py-3.5 sm:px-5 sm:py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]">
              <Users className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-[#1F2937]">
                User Directory
              </h2>
              <p className="truncate text-xs text-[#6B7280]">
                Manage hub user accounts and roles in MongoDB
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
                aria-label="Refresh user list"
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
                Create User
              </button>
            </div>
          </div>
        </div>

        {/* Table Format Across All Devices */}
        <div className="no-scrollbar overflow-x-auto touch-pan-x">
          <table className="w-full min-w-[1000px] border-collapse text-left whitespace-nowrap">
            <thead>
              <tr className="border-b border-[#E5E7EB] bg-[#F7F9FA] text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                <th className="px-5 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone No</th>
                <th className="px-4 py-3">Hub</th>
                <th className="px-4 py-3">Role</th>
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
                    colSpan={9}
                    className="px-5 py-12 text-center text-xs text-[#6B7280]"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-[#166B5B]" />
                      Loading user records...
                    </span>
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="px-5 py-12 text-center text-xs text-[#6B7280]"
                  >
                    No user records found. Click &quot;Create User&quot; to add
                    one.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="transition-colors hover:bg-[#F7F9FA]"
                  >
                    <td className="px-5 py-3.5 font-semibold text-[#1F2937]">
                      {user.name}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#4B5563]">
                      {user.email}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#1F2937]">
                      {user.phone}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[#1F2937]">
                      {user.hubName ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                          <span>{user.hubName}</span>
                        </span>
                      ) : (
                        <span className="text-[#9CA3AF]">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                          ROLE_BADGE_STYLES[user.role]
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                          STATUS_BADGE_STYLES[user.status]
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                        <span className="text-xs font-medium text-[#1F2937]">
                          {user.createdByName}
                        </span>
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                            CREATOR_ROLE_STYLES[user.createdByRole]
                          }`}
                        >
                          {user.createdByRole}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                      {new Date(user.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(user)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:border-[#166B5B] hover:text-[#166B5B]"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(user)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:border-[#166B5B] hover:text-[#166B5B]"
                        >
                          {user.status === "Active"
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
        <CreateUserModal
          key={editingUser?.id ?? "create"}
          open={modalOpen}
          editingUser={editingUser}
          hubs={hubs}
          onClose={handleCloseModal}
          onSaved={handleUserSaved}
        />
      )}

      <ConfirmStatusModal
        open={Boolean(confirmTarget)}
        title={
          pendingNextStatus === "Inactive"
            ? "Set User Inactive?"
            : "Activate User Account?"
        }
        description={
          confirmTarget
            ? pendingNextStatus === "Inactive"
              ? `${confirmTarget.name} (${confirmTarget.role}) will be marked Inactive.`
              : `${confirmTarget.name} (${confirmTarget.role}) will be marked Active.`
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
