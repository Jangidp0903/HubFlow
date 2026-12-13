"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ClipboardCheck,
  Copy,
  Loader2,
  Printer,
  RefreshCw,
} from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import type { EodReportData } from "@/lib/validations/eodReport";

interface EodReportPageProps {
  isHubScoped: boolean;
  userHubName: string;
  initialDate: string;
}

function formatDisplayDate(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function buildSimpleEodText(report: EodReportData): string {
  const { date, scopeHubName, movement, closingStock } = report;
  const lines = [
    `*HubFlow EOD Report - ${formatDisplayDate(date)}*`,
    `Hub: ${scopeHubName}`,
    ``,
    `*Today's Operations*`,
    `Deployments: ${movement.totalDeployments} (Rider: ${movement.riderDeployments}, Vendor: ${movement.vendorDeployments})`,
    `Returns: ${movement.totalReturns}`,
    `Recoveries: ${movement.totalRecoveries}`,
    `Exchanges: ${movement.totalExchanges}`,
    ``,
    `*Closing Stock*`,
    `RFD: ${closingStock.rfd}`,
    `RFD without Battery: ${closingStock.rfdWithoutBattery}`,
    `Without No Plate: ${closingStock.withoutNoPlate}`,
    `Down: ${closingStock.down}`,
    `Active in Field: ${closingStock.activeInFieldTotal} (Rider: ${closingStock.withRider}, Vendor: ${closingStock.withVendor})`,
    `Total Fleet: ${closingStock.totalFleet}`,
  ];

  return lines.join("\n");
}

export function EodReportPage({
  isHubScoped,
  userHubName,
  initialDate,
}: EodReportPageProps) {
  const toast = useToast();

  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [selectedHubId, setSelectedHubId] = useState("");
  const [report, setReport] = useState<EodReportData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(
    async (dateStr: string, hubIdStr: string) => {
      try {
        const params = new URLSearchParams({ date: dateStr });
        if (hubIdStr) params.set("hubId", hubIdStr);

        const response = await fetch(`/api/eod-report?${params.toString()}`);
        const data = (await response.json().catch(() => ({}))) as {
          report?: EodReportData;
          error?: string;
        };

        if (!response.ok || !data.report) {
          toast.error(
            "Load Failed",
            data.error ?? "Unable to load EOD report."
          );
          setLoading(false);
          return;
        }

        setReport(data.report);
      } catch {
        toast.error("Network Error", "Unable to load EOD report.");
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ date: selectedDate });
    if (selectedHubId) params.set("hubId", selectedHubId);

    fetch(`/api/eod-report?${params.toString()}`)
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          report?: EodReportData;
          error?: string;
        };
        if (!active) return;
        if (!response.ok || !data.report) {
          toast.error(
            "Load Failed",
            data.error ?? "Unable to load EOD report."
          );
          return;
        }
        setReport(data.report);
      })
      .catch(() => {
        if (active) {
          toast.error("Network Error", "Unable to load EOD report.");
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
  }, [selectedDate, selectedHubId, toast]);

  const handleRefresh = () => {
    setLoading(true);
    void loadReport(selectedDate, selectedHubId);
  };

  const handleCopySummary = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(buildSimpleEodText(report));
      toast.success("Copied", "EOD report copied to clipboard.");
    } catch {
      toast.error("Copy Failed", "Unable to copy EOD report.");
    }
  };

  return (
    <div className="space-y-4">
      {/* Print-only Header */}
      <div className="hidden border-b border-[#E5E7EB] pb-3 print:block">
        <h1 className="text-base font-bold text-[#1F2937]">
          HubFlow — Daily EOD Report
        </h1>
        <p className="text-xs text-[#4B5563]">
          Date: {formatDisplayDate(selectedDate)} · Hub:{" "}
          {report?.scopeHubName ?? (userHubName || "All Hubs")}
        </p>
      </div>

      {/* Header Bar */}
      <div className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-3.5 sm:px-5 sm:py-4 print:hidden">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B7DBD2] bg-[#E8F3F0] text-[#166B5B]">
              <ClipboardCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-[#1F2937]">
                EOD Report
              </h2>
              <p className="truncate text-xs text-[#6B7280]">
                {isHubScoped
                  ? `Daily summary for ${userHubName || "your hub"}`
                  : "Daily operations & closing stock summary"}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <div
              className={`grid gap-2 sm:flex sm:items-center ${
                !isHubScoped ? "grid-cols-2" : "grid-cols-1"
              }`}
            >
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) {
                    setLoading(true);
                    setSelectedDate(e.target.value);
                  }
                }}
                aria-label="Select EOD report date"
                className="h-8 w-full min-w-0 rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#1F2937] focus:border-[#166B5B] focus:outline-none sm:w-auto"
              />

              {!isHubScoped && (
                <select
                  value={selectedHubId}
                  onChange={(e) => {
                    setLoading(true);
                    setSelectedHubId(e.target.value);
                  }}
                  aria-label="Filter EOD report by hub"
                  className="h-8 w-full min-w-0 cursor-pointer rounded-md border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#1F2937] focus:border-[#166B5B] focus:outline-none sm:w-auto"
                >
                  <option value="">All Hubs</option>
                  {(report?.hubs ?? []).map((hub) => (
                    <option key={hub.id} value={hub.id}>
                      {hub.hubName}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading}
                aria-label="Refresh EOD report"
                title="Refresh"
                className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F7F9FA] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                />
              </button>

              <button
                type="button"
                onClick={() => void handleCopySummary()}
                disabled={loading || !report}
                className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#1F2937] whitespace-nowrap hover:bg-[#F7F9FA] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-initial"
              >
                <Copy className="h-3.5 w-3.5 text-[#166B5B]" />
                <span>Copy</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                disabled={loading || !report}
                className="inline-flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#166B5B] px-3 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#115447] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-initial"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading && !report ? (
        <div className="flex items-center justify-center rounded-lg border border-[#E5E7EB] bg-white py-14 text-xs text-[#6B7280]">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-[#166B5B]" />
            Loading EOD report...
          </span>
        </div>
      ) : report ? (
        <>
          {/* 2-Card Simple Summary: Today's Operations + Closing Stock */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Card 1: Today's Operations */}
            <div className="rounded-lg border border-[#E5E7EB] bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-3 sm:px-5 sm:py-3.5">
                <h3 className="text-sm font-semibold text-[#1F2937]">
                  Today&apos;s Operations
                </h3>
                <span className="shrink-0 text-xs font-medium text-[#6B7280]">
                  {formatDisplayDate(report.date)}
                </span>
              </div>
              <div className="divide-y divide-[#E5E7EB] px-4 text-sm sm:px-5">
                <div className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-[#1F2937]">Deployments</p>
                    <p className="text-xs text-[#6B7280]">
                      Rider: {report.movement.riderDeployments} · Vendor:{" "}
                      {report.movement.vendorDeployments}
                    </p>
                  </div>
                  <span className="text-base font-bold text-[#166B5B]">
                    {report.movement.totalDeployments}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium text-[#1F2937]">Returns</p>
                    <p className="text-xs text-[#6B7280]">
                      Rider: {report.movement.riderReturns} · Vendor:{" "}
                      {report.movement.vendorReturns} · RSA:{" "}
                      {report.movement.rsaReturns}
                    </p>
                  </div>
                  <span className="text-base font-bold text-[#1F2937]">
                    {report.movement.totalReturns}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3">
                  <p className="font-medium text-[#1F2937]">Recoveries</p>
                  <span className="text-base font-bold text-[#1F2937]">
                    {report.movement.totalRecoveries}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3">
                  <p className="font-medium text-[#1F2937]">Exchanges</p>
                  <span className="text-base font-bold text-[#1F2937]">
                    {report.movement.totalExchanges}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 2: Closing Stock */}
            <div className="rounded-lg border border-[#E5E7EB] bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-3 sm:px-5 sm:py-3.5">
                <h3 className="text-sm font-semibold text-[#1F2937]">
                  Closing Stock
                </h3>
                <span className="shrink-0 text-xs font-semibold text-[#1F2937]">
                  Total Fleet: {report.closingStock.totalFleet}
                </span>
              </div>
              <div className="divide-y divide-[#E5E7EB] px-4 text-sm sm:px-5">
                <div className="flex items-center justify-between gap-3 py-3">
                  <p className="font-medium text-[#1F2937]">RFD (Ready)</p>
                  <span className="text-base font-bold text-[#065F46]">
                    {report.closingStock.rfd}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3">
                  <p className="font-medium text-[#1F2937]">
                    RFD without Battery
                  </p>
                  <span className="text-base font-bold text-[#92400E]">
                    {report.closingStock.rfdWithoutBattery}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3">
                  <p className="font-medium text-[#1F2937]">Without No Plate</p>
                  <span className="text-base font-bold text-[#1E40AF]">
                    {report.closingStock.withoutNoPlate}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3">
                  <p className="font-medium text-[#1F2937]">Down</p>
                  <span className="text-base font-bold text-[#991B1B]">
                    {report.closingStock.down}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-medium text-[#1F2937]">
                      Active in Field
                    </p>
                    <p className="text-xs text-[#6B7280]">
                      Rider: {report.closingStock.withRider} · Vendor:{" "}
                      {report.closingStock.withVendor}
                    </p>
                  </div>
                  <span className="text-base font-bold text-[#166B5B]">
                    {report.closingStock.activeInFieldTotal}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
