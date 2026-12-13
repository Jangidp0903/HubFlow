"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Building2,
  ClipboardCheck,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Truck,
} from "lucide-react";
import {
  CreateDailyOperationModal,
  type DailyOperationInitialMode,
} from "@/components/dashboard/CreateDailyOperationModal";
import { useDashboardSearch } from "@/components/dashboard/DashboardShell";
import { useToast } from "@/components/ui/ToastProvider";
import {
  OPERATION_TYPES,
  PARTY_TYPES,
  type DailyOperationRecord,
  type DailyOperationSummary,
  type OperationType,
  type PartyType,
} from "@/lib/validations/dailyOperation";
import type { VehicleRecord } from "@/lib/validations/vehicle";

interface DailyOperationsPageProps {
  canManage: boolean;
  userHubName: string;
  initialDate: string;
}

const EMPTY_SUMMARY: DailyOperationSummary = {
  totalDeployments: 0,
  riderDeployments: 0,
  vendorDeployments: 0,
  totalReturns: 0,
  riderReturns: 0,
  vendorReturns: 0,
  rsaReturns: 0,
  totalRecoveries: 0,
  totalExchanges: 0,
  rsaOperations: 0,
  activeDeployedTotal: 0,
  activeDeployedRider: 0,
  activeDeployedVendor: 0,
};

const OPERATION_BADGE_STYLES: Record<OperationType, string> = {
  Deployment: "border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]",
  Return: "border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]",
  Recovery: "border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]",
  Exchange: "border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]",
};

const PARTY_BADGE_STYLES: Record<PartyType, string> = {
  Rider: "border-[#E5E7EB] bg-[#F3F4F6] text-[#374151]",
  Vendor: "border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]",
  RSA: "border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]",
};

function formatVehiclesCell(op: DailyOperationRecord): string {
  if (op.items.length === 0) return "—";
  if (op.operationType === "Exchange") {
    const inItem = op.items.find((item) => item.direction === "IN");
    const outItem = op.items.find((item) => item.direction === "OUT");
    const inLabel = inItem ? inItem.vehicleNo || inItem.chassisNo : "—";
    const outLabel = outItem ? outItem.vehicleNo || outItem.chassisNo : "—";
    return `IN: ${inLabel} -> OUT: ${outLabel}`;
  }
  if (op.items.length === 1) {
    const item = op.items[0];
    return item.vehicleNo ? `${item.vehicleNo} (${item.chassisNo})` : item.chassisNo;
  }
  const firstTwo = op.items
    .slice(0, 2)
    .map((item) => item.vehicleNo || item.chassisNo)
    .join(", ");
  const remaining = op.items.length - 2;
  return remaining > 0
    ? `${op.items.length} Vehicles (${firstTwo} +${remaining})`
    : `${op.items.length} Vehicles (${firstTwo})`;
}

function formatStatusCell(op: DailyOperationRecord): string {
  if (op.operationType === "Deployment") {
    return `${op.totalOutCount} Deployed`;
  }
  if (op.operationType === "Exchange") {
    const inItem = op.items.find((item) => item.direction === "IN");
    return inItem
      ? `Returned: ${inItem.newStatus} | 1 Out`
      : "Exchanged";
  }
  const statuses = Array.from(
    new Set(op.items.map((item) => item.newStatus))
  );
  return statuses.join(", ");
}

export function DailyOperationsPage({
  canManage,
  userHubName,
  initialDate,
}: DailyOperationsPageProps) {
  const searchQuery = useDashboardSearch();
  const toast = useToast();

  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [activeTab, setActiveTab] = useState<"log" | "deployed">("log");
  const [operationFilter, setOperationFilter] = useState<
    "All" | OperationType
  >("All");
  const [partyFilter, setPartyFilter] = useState<"All" | PartyType>("All");

  const [summary, setSummary] = useState<DailyOperationSummary>(EMPTY_SUMMARY);
  const [operations, setOperations] = useState<DailyOperationRecord[]>([]);
  const [deployedVehicles, setDeployedVehicles] = useState<VehicleRecord[]>([]);
  const [availableVehicles, setAvailableVehicles] = useState<VehicleRecord[]>(
    []
  );
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalKey, setModalKey] = useState(0);
  const [initialModalMode, setInitialModalMode] =
    useState<DailyOperationInitialMode | null>(null);

  const fetchOperations = useCallback(
    async (dateStr: string) => {
      try {
        const response = await fetch(
          `/api/daily-operations?date=${encodeURIComponent(dateStr)}`
        );
        const data = (await response.json().catch(() => ({}))) as {
          summary?: DailyOperationSummary;
          operations?: DailyOperationRecord[];
          deployedVehicles?: VehicleRecord[];
          availableVehicles?: VehicleRecord[];
          error?: string;
        };

        if (!response.ok) {
          toast.error(
            "Load Failed",
            data.error ?? "Unable to fetch daily operations."
          );
          setLoading(false);
          return;
        }

        setSummary(data.summary ?? EMPTY_SUMMARY);
        setOperations(data.operations ?? []);
        setDeployedVehicles(data.deployedVehicles ?? []);
        setAvailableVehicles(data.availableVehicles ?? []);
      } catch {
        toast.error("Network Error", "Unable to load daily operations.");
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    let active = true;
    fetch(`/api/daily-operations?date=${encodeURIComponent(selectedDate)}`)
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          summary?: DailyOperationSummary;
          operations?: DailyOperationRecord[];
          deployedVehicles?: VehicleRecord[];
          availableVehicles?: VehicleRecord[];
          error?: string;
        };
        if (!active) return;
        if (!response.ok) {
          toast.error(
            "Load Failed",
            data.error ?? "Unable to fetch daily operations."
          );
          return;
        }
        setSummary(data.summary ?? EMPTY_SUMMARY);
        setOperations(data.operations ?? []);
        setDeployedVehicles(data.deployedVehicles ?? []);
        setAvailableVehicles(data.availableVehicles ?? []);
      })
      .catch(() => {
        if (active) {
          toast.error("Network Error", "Unable to load daily operations.");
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
  }, [selectedDate, toast]);

  const handleDateChange = (nextDate: string) => {
    setLoading(true);
    setSelectedDate(nextDate);
  };

  const handleRefresh = () => {
    setLoading(true);
    void fetchOperations(selectedDate);
  };

  const handleOpenNewModal = (mode?: DailyOperationInitialMode) => {
    setInitialModalMode(mode ?? null);
    setModalKey((prev) => prev + 1);
    setModalOpen(true);
  };

  const filteredOperations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return operations.filter((op) => {
      const matchesType =
        operationFilter === "All" || op.operationType === operationFilter;
      const matchesParty =
        partyFilter === "All" || op.partyType === partyFilter;
      const matchesSearch =
        !q ||
        op.partyName.toLowerCase().includes(q) ||
        op.partyPhone.toLowerCase().includes(q) ||
        op.hubName.toLowerCase().includes(q) ||
        op.createdByName.toLowerCase().includes(q) ||
        op.items.some(
          (item) =>
            item.vehicleNo.toLowerCase().includes(q) ||
            item.chassisNo.toLowerCase().includes(q)
        );
      return matchesType && matchesParty && matchesSearch;
    });
  }, [operations, operationFilter, partyFilter, searchQuery]);

  const filteredDeployed = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return deployedVehicles.filter((v) => {
      const matchesParty =
        partyFilter === "All" || v.activeAssignment?.partyType === partyFilter;
      const matchesSearch =
        !q ||
        v.vehicleNo.toLowerCase().includes(q) ||
        v.chassisNo.toLowerCase().includes(q) ||
        v.hubName.toLowerCase().includes(q) ||
        (v.activeAssignment?.partyName ?? "").toLowerCase().includes(q) ||
        (v.activeAssignment?.partyPhone ?? "").toLowerCase().includes(q);
      return matchesParty && matchesSearch;
    });
  }, [deployedVehicles, partyFilter, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Daily Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 xl:grid-cols-5">
        <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
              Deployments
            </span>
            <Truck className="h-4 w-4 shrink-0 text-[#166B5B]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#1F2937] sm:text-2xl">
            {summary.totalDeployments}
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280] sm:text-xs">
            Rider: <span className="font-semibold text-[#1F2937]">{summary.riderDeployments}</span>{" "}
            · Vendor: <span className="font-semibold text-[#1F2937]">{summary.vendorDeployments}</span>
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
              Returns
            </span>
            <RotateCcw className="h-4 w-4 shrink-0 text-[#065F46]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#1F2937] sm:text-2xl">
            {summary.totalReturns}
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280] sm:text-xs">
            R: <span className="font-semibold text-[#1F2937]">{summary.riderReturns}</span>{" "}
            · V: <span className="font-semibold text-[#1F2937]">{summary.vendorReturns}</span>{" "}
            · RSA: <span className="font-semibold text-[#1F2937]">{summary.rsaReturns}</span>
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
              Recoveries
            </span>
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#D97706]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#1F2937] sm:text-2xl">
            {summary.totalRecoveries}
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280] sm:text-xs">
            Returned to hub stock
          </p>
        </div>

        <div className="rounded-lg border border-[#E5E7EB] bg-white p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
              Exchanges &amp; RSA
            </span>
            <ArrowLeftRight className="h-4 w-4 shrink-0 text-[#2563EB]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#1F2937] sm:text-2xl">
            {summary.totalExchanges}
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280] sm:text-xs">
            RSA Ops:{" "}
            <span className="font-semibold text-[#1F2937]">
              {summary.rsaOperations}
            </span>
          </p>
        </div>

        <div className="col-span-2 rounded-lg border border-[#E5E7EB] bg-white p-3.5 sm:p-4 md:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
              Active in Field
            </span>
            <Building2 className="h-4 w-4 shrink-0 text-[#166B5B]" />
          </div>
          <p className="mt-1.5 text-xl font-bold text-[#166B5B] sm:text-2xl">
            {summary.activeDeployedTotal}
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280] sm:text-xs">
            Rider: <span className="font-semibold text-[#1F2937]">{summary.activeDeployedRider}</span>{" "}
            · Vendor: <span className="font-semibold text-[#1F2937]">{summary.activeDeployedVendor}</span>
          </p>
        </div>
      </div>

      {/* Main Directory Card */}
      <div className="rounded-lg border border-[#E5E7EB] bg-white">
        {/* Header Bar */}
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] px-4 py-3.5 sm:px-5 sm:py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-[#1F2937]">
                Daily Operations
              </h2>
              <p className="truncate text-xs text-[#6B7280]">
                {canManage
                  ? userHubName
                    ? `Manage deployments, returns, recoveries & exchanges for ${userHubName}`
                    : "Manage daily hub vehicle operations"
                  : "View daily operations and active field vehicles across all hubs"}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) handleDateChange(e.target.value);
                }}
                aria-label="Filter operations by date"
                className="h-8 min-w-0 flex-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#1F2937] focus:border-[#166B5B] focus:outline-none sm:w-auto sm:flex-initial"
              />

              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                aria-label="Refresh daily operations"
                title="Refresh"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F7F9FA] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/eod-report"
                className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#1F2937] whitespace-nowrap hover:border-[#166B5B] hover:text-[#166B5B] sm:flex-initial"
              >
                <ClipboardCheck className="h-3.5 w-3.5 text-[#166B5B]" />
                <span>EOD Report</span>
              </Link>

              {canManage && (
                <button
                  type="button"
                  onClick={() => handleOpenNewModal()}
                  className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#166B5B] px-3 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#115447] sm:flex-initial"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Operation
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sub-bar: View Switcher & Filters */}
        <div className="flex flex-col gap-2.5 border-b border-[#E5E7EB] bg-[#F7F9FA] px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
            <button
              type="button"
              onClick={() => setActiveTab("log")}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-center text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === "log"
                  ? "border-[#166B5B] bg-[#166B5B] text-white"
                  : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6]"
              }`}
            >
              Daily Log ({operations.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("deployed")}
              className={`cursor-pointer rounded-md border px-3 py-1.5 text-center text-xs font-semibold whitespace-nowrap transition-colors ${
                activeTab === "deployed"
                  ? "border-[#166B5B] bg-[#166B5B] text-white"
                  : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6]"
              }`}
            >
              Active in Field ({deployedVehicles.length})
            </button>
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto sm:flex-wrap">
            {activeTab === "log" &&
              (["All", ...OPERATION_TYPES] as const).map((opType) => (
                <button
                  key={opType}
                  type="button"
                  onClick={() => setOperationFilter(opType)}
                  className={`shrink-0 cursor-pointer rounded-md border px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    operationFilter === opType
                      ? "border-[#166B5B] bg-[#E8F3F0] text-[#166B5B]"
                      : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6]"
                  }`}
                >
                  {opType}
                </button>
              ))}

            {activeTab === "log" && (
              <span className="mx-1 h-4 w-px shrink-0 bg-[#E5E7EB]" />
            )}

            {(["All", ...PARTY_TYPES] as const).map((party) => (
              <button
                key={party}
                type="button"
                onClick={() => setPartyFilter(party)}
                className={`shrink-0 cursor-pointer rounded-md border px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  partyFilter === party
                    ? "border-[#1F2937] bg-[#1F2937] text-white"
                    : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6]"
                }`}
              >
                {party === "All" ? "All Parties" : party}
              </button>
            ))}
          </div>
        </div>

        {/* Table Content */}
        {activeTab === "log" ? (
          <div className="no-scrollbar overflow-x-auto touch-pan-x">
            <table className="w-full min-w-[1000px] border-collapse text-left whitespace-nowrap">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F7F9FA] text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                  <th className="px-5 py-3">Time</th>
                  <th className="px-4 py-3">Operation</th>
                  <th className="px-4 py-3">Party / Channel</th>
                  <th className="px-4 py-3">Hub</th>
                  <th className="px-4 py-3">Vehicles</th>
                  <th className="px-4 py-3">Status Result</th>
                  <th className="px-5 py-3">Recorded By</th>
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
                        Loading daily operations...
                      </span>
                    </td>
                  </tr>
                ) : filteredOperations.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-12 text-center text-xs text-[#6B7280]"
                    >
                      No operations recorded for {selectedDate}.
                    </td>
                  </tr>
                ) : (
                  filteredOperations.map((op) => (
                    <tr
                      key={op.id}
                      className="transition-colors hover:bg-[#F7F9FA]"
                    >
                      <td className="px-5 py-3.5 text-xs font-medium text-[#6B7280]">
                        {new Date(op.createdAt).toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${
                            OPERATION_BADGE_STYLES[op.operationType]
                          }`}
                        >
                          {op.operationType}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                              PARTY_BADGE_STYLES[op.partyType]
                            }`}
                          >
                            {op.partyType}
                          </span>
                          {op.partyName && (
                            <span className="text-xs font-semibold text-[#1F2937]">
                              {op.partyName}
                            </span>
                          )}
                          {op.partyPhone && (
                            <span className="text-xs text-[#6B7280]">
                              ({op.partyPhone})
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[#1F2937]">
                        {op.hubName || "—"}
                      </td>
                      <td
                        className="px-4 py-3.5 text-xs font-medium text-[#1F2937]"
                        title={op.items
                          .map(
                            (i) =>
                              `${i.direction}: ${i.vehicleNo || i.chassisNo} (${i.newStatus})`
                          )
                          .join("\n")}
                      >
                        {formatVehiclesCell(op)}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[#374151]">
                        {formatStatusCell(op)}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-[#374151]">
                        <span className="font-medium text-[#1F2937]">
                          {op.createdByName}
                        </span>{" "}
                        <span className="text-[#6B7280]">
                          ({op.createdByRole})
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="no-scrollbar overflow-x-auto touch-pan-x">
            <table className="w-full min-w-[920px] border-collapse text-left whitespace-nowrap">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F7F9FA] text-[11px] font-semibold tracking-wider text-[#6B7280] uppercase">
                  <th className="px-5 py-3">Vehicle No.</th>
                  <th className="px-4 py-3">Chassis No.</th>
                  <th className="px-4 py-3">Hub</th>
                  <th className="px-4 py-3">Party</th>
                  <th className="px-4 py-3">Assigned To</th>
                  <th className="px-4 py-3">Deployed At</th>
                  {canManage && (
                    <th className="px-5 py-3 text-right">Quick Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan={canManage ? 7 : 6}
                      className="px-5 py-12 text-center text-xs text-[#6B7280]"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Loader2 className="h-4 w-4 animate-spin text-[#166B5B]" />
                        Loading deployed vehicles...
                      </span>
                    </td>
                  </tr>
                ) : filteredDeployed.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canManage ? 7 : 6}
                      className="px-5 py-12 text-center text-xs text-[#6B7280]"
                    >
                      No vehicles currently deployed in field.
                    </td>
                  </tr>
                ) : (
                  filteredDeployed.map((vehicle) => (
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
                        {vehicle.hubName || "—"}
                      </td>
                      <td className="px-4 py-3.5">
                        {vehicle.activeAssignment ? (
                          <span
                            className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                              PARTY_BADGE_STYLES[
                                vehicle.activeAssignment.partyType
                              ]
                            }`}
                          >
                            {vehicle.activeAssignment.partyType}
                          </span>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[#1F2937]">
                        {vehicle.activeAssignment?.partyName || "—"}
                        {vehicle.activeAssignment?.partyPhone
                          ? ` (${vehicle.activeAssignment.partyPhone})`
                          : ""}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#6B7280]">
                        {vehicle.activeAssignment?.deployedAt
                          ? new Date(
                              vehicle.activeAssignment.deployedAt
                            ).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"}
                      </td>
                      {canManage && (
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenNewModal({
                                  operationType: "Return",
                                  partyType:
                                    vehicle.activeAssignment?.partyType ??
                                    "Rider",
                                  preselectedDeployedVehicleId: vehicle.id,
                                  partyName:
                                    vehicle.activeAssignment?.partyName ?? "",
                                  partyPhone:
                                    vehicle.activeAssignment?.partyPhone ?? "",
                                })
                              }
                              className="cursor-pointer rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:border-[#166B5B] hover:text-[#166B5B]"
                            >
                              Return
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenNewModal({
                                  operationType: "Recovery",
                                  partyType: "RSA",
                                  preselectedDeployedVehicleId: vehicle.id,
                                  partyName:
                                    vehicle.activeAssignment?.partyName ?? "",
                                  partyPhone:
                                    vehicle.activeAssignment?.partyPhone ?? "",
                                })
                              }
                              className="cursor-pointer rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:border-[#D97706] hover:text-[#92400E]"
                            >
                              Recovery
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleOpenNewModal({
                                  operationType: "Exchange",
                                  partyType:
                                    vehicle.activeAssignment?.partyType ===
                                    "RSA"
                                      ? "RSA"
                                      : "Rider",
                                  preselectedDeployedVehicleId: vehicle.id,
                                  partyName:
                                    vehicle.activeAssignment?.partyName ?? "",
                                  partyPhone:
                                    vehicle.activeAssignment?.partyPhone ?? "",
                                })
                              }
                              className="cursor-pointer rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#1F2937] hover:border-[#2563EB] hover:text-[#1E40AF]"
                            >
                              Exchange
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {canManage && modalOpen && (
        <CreateDailyOperationModal
          key={modalKey}
          open={modalOpen}
          initialMode={initialModalMode}
          availableVehicles={availableVehicles}
          deployedVehicles={deployedVehicles}
          todayDate={initialDate}
          userHubName={userHubName}
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setLoading(true);
            if (selectedDate !== initialDate) {
              setSelectedDate(initialDate);
            } else {
              void fetchOperations(initialDate);
            }
          }}
        />
      )}
    </div>
  );
}
