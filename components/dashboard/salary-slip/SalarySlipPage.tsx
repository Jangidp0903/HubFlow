"use client";

import React, { useMemo, useState } from "react";
import {
  Download,
  FileText,
  Loader2,
  Pencil,
  Printer,
} from "lucide-react";
import { EditDetailsModal } from "@/components/dashboard/salary-slip/EditDetailsModal";
import { SalarySlipPreview } from "@/components/dashboard/salary-slip/SalarySlipPreview";
import { useToast } from "@/components/ui/ToastProvider";
import {
  DEFAULT_COMPANY_DETAILS,
  DEFAULT_EMPLOYEE_DETAILS,
  SALARY_MONTH_PRESETS,
  calculateSalarySlip,
  createSalarySlipState,
} from "@/data/salarySlipPresets";
import {
  downloadCombinedSalarySlipsPdf,
  downloadSalarySlipPdf,
} from "@/lib/payroll/salarySlipPdf";
import type {
  AttendanceDetails,
  CompanyDetails,
  EarningsBreakdown,
  EmployeeDeductions,
  EmployeeDetails,
  EmployerContributions,
  SalaryMonthId,
  SalarySlipState,
} from "@/types/salarySlip";

type MonthFilter = "all" | SalaryMonthId;

function createInitialMonthsState(): Record<SalaryMonthId, SalarySlipState> {
  return {
    "sep-2026": createSalarySlipState("sep-2026"),
    "oct-2026": createSalarySlipState("oct-2026"),
    "nov-2026": createSalarySlipState("nov-2026"),
  };
}

export function SalarySlipPage() {
  const toast = useToast();
  const [company, setCompany] = useState<CompanyDetails>(DEFAULT_COMPANY_DETAILS);
  const [employee, setEmployee] = useState<EmployeeDetails>(
    DEFAULT_EMPLOYEE_DETAILS
  );
  const [monthsData, setMonthsData] = useState<
    Record<SalaryMonthId, SalarySlipState>
  >(() => createInitialMonthsState());
  const [viewFilter, setViewFilter] = useState<MonthFilter>("all");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingMonthId, setEditingMonthId] =
    useState<SalaryMonthId>("sep-2026");
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const visibleEntries = useMemo(() => {
    const targetIds: SalaryMonthId[] =
      viewFilter === "all"
        ? SALARY_MONTH_PRESETS.map((p) => p.id)
        : [viewFilter];

    return targetIds.map((id) => {
      const merged: SalarySlipState = {
        ...monthsData[id],
        company,
        employee,
      };
      return {
        data: merged,
        calculations: calculateSalarySlip(merged),
      };
    });
  }, [company, employee, monthsData, viewFilter]);

  const activeEditingSlip: SalarySlipState = useMemo(
    () => ({
      ...monthsData[editingMonthId],
      company,
      employee,
    }),
    [company, employee, editingMonthId, monthsData]
  );

  const handleOpenEdit = (monthId?: SalaryMonthId) => {
    setEditingMonthId(
      monthId ?? (viewFilter === "all" ? "sep-2026" : viewFilter)
    );
    setEditModalOpen(true);
  };

  const handleResetAll = () => {
    setCompany({ ...DEFAULT_COMPANY_DETAILS });
    setEmployee({ ...DEFAULT_EMPLOYEE_DETAILS });
    setMonthsData(createInitialMonthsState());
    toast.info(
      "Defaults Restored",
      "All 3 months and employee details reset to original payroll figures."
    );
  };

  const handleUpdateCompany = (patch: Partial<CompanyDetails>) => {
    setCompany((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateEmployee = (patch: Partial<EmployeeDetails>) => {
    setEmployee((prev) => ({ ...prev, ...patch }));
  };

  const updateMonthField = (
    updater: (current: SalarySlipState) => SalarySlipState
  ) => {
    setMonthsData((prev) => ({
      ...prev,
      [editingMonthId]: updater(prev[editingMonthId]),
    }));
  };

  const handleUpdateAttendance = (patch: Partial<AttendanceDetails>) => {
    updateMonthField((curr) => ({
      ...curr,
      attendance: { ...curr.attendance, ...patch },
    }));
  };

  const handleUpdateEarnings = (patch: Partial<EarningsBreakdown>) => {
    updateMonthField((curr) => ({
      ...curr,
      earnings: { ...curr.earnings, ...patch },
    }));
  };

  const handleUpdateDeductions = (patch: Partial<EmployeeDeductions>) => {
    updateMonthField((curr) => ({
      ...curr,
      employeeDeductions: { ...curr.employeeDeductions, ...patch },
    }));
  };

  const handleUpdateEmployerContributions = (
    patch: Partial<EmployerContributions>
  ) => {
    updateMonthField((curr) => ({
      ...curr,
      employerContributions: { ...curr.employerContributions, ...patch },
    }));
  };

  const handleUpdateActualCredited = (value: number) => {
    updateMonthField((curr) => ({
      ...curr,
      actualSalaryCredited: value,
    }));
  };

  const handleDownloadPrimary = async () => {
    setDownloadingId("primary");
    try {
      const filename =
        visibleEntries.length === 1
          ? await downloadSalarySlipPdf(
              visibleEntries[0].data,
              visibleEntries[0].calculations
            )
          : await downloadCombinedSalarySlipsPdf(visibleEntries);
      toast.success("PDF Downloaded", `${filename} saved to your device.`);
    } catch {
      toast.error(
        "PDF Export Failed",
        "Unable to generate PDF. Please use Print > Save as PDF."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadSingle = async (
    entry: { data: SalarySlipState; calculations: ReturnType<typeof calculateSalarySlip> }
  ) => {
    setDownloadingId(entry.data.monthId);
    try {
      const filename = await downloadSalarySlipPdf(
        entry.data,
        entry.calculations
      );
      toast.success("PDF Downloaded", `${filename} saved to your device.`);
    } catch {
      toast.error(
        "PDF Export Failed",
        "Unable to generate PDF. Please use Print > Save as PDF."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact PDF Document Toolbar */}
      <div className="rounded-lg border border-[#CBD5E1] bg-white px-4 py-3.5 shadow-xs sm:px-5 print:hidden">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F294A] text-white">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-[#0F294A] sm:text-base">
                Salary Slips — {employee.name || "Employee"}
              </h2>
              <p className="truncate text-xs text-[#64748B]">
                {employee.employeeId} · {employee.designation} ·{" "}
                {employee.department} · Sep – Nov 2026 (A4 PDF Layout)
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            {/* Month View Switcher */}
            <div className="grid w-full grid-cols-2 gap-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-1 min-[440px]:grid-cols-4 sm:inline-flex sm:w-auto sm:gap-0 sm:p-0.5">
              <button
                type="button"
                onClick={() => setViewFilter("all")}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-center text-xs font-semibold whitespace-nowrap transition-colors ${
                  viewFilter === "all"
                    ? "bg-[#0F294A] text-white"
                    : "text-[#475569] hover:text-[#0F294A]"
                }`}
              >
                All 3 Months
              </button>
              {SALARY_MONTH_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setViewFilter(preset.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-center text-xs font-semibold whitespace-nowrap transition-colors ${
                    viewFilter === preset.id
                      ? "bg-[#0F294A] text-white"
                      : "text-[#475569] hover:text-[#0F294A]"
                  }`}
                >
                  {preset.shortLabel}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 [&>button]:flex-1 [&>button]:justify-center sm:[&>button]:flex-initial">
              <button
                type="button"
                onClick={() => handleOpenEdit()}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#334155] whitespace-nowrap hover:bg-[#F8FAFC] hover:text-[#0F294A]"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit Details</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F294A] whitespace-nowrap hover:bg-[#F8FAFC]"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Print</span>
              </button>

              <button
                type="button"
                onClick={() => void handleDownloadPrimary()}
                disabled={downloadingId !== null}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-[#0F294A] px-3.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-[#1E3A5F] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {downloadingId === "primary" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>
                  {downloadingId === "primary"
                    ? "Exporting..."
                    : viewFilter === "all"
                      ? "Download 3-Month PDF"
                      : "Download PDF"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Unified 3-Month Salary Slip List */}
      <div className="mx-auto max-w-[794px] overflow-hidden rounded-lg border border-[#CBD5E1] bg-white divide-y-4 divide-[#CBD5E1] print:max-w-none print:overflow-visible print:rounded-none print:border-0 print:divide-y-0">
        {visibleEntries.map((entry, idx) => {
          const pageNum = idx + 1;
          const totalPages = visibleEntries.length;
          const isLast = idx === totalPages - 1;

          return (
            <div key={entry.data.monthId}>
              {/* List Item Header (Hidden in Print) */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 sm:px-6 print:hidden">
                <span className="text-xs font-semibold text-[#0F294A]">
                  {pageNum}. {entry.data.monthLabel}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(entry.data.monthId)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-medium text-[#334155] hover:border-[#0F294A] hover:text-[#0F294A]"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownloadSingle(entry)}
                    disabled={downloadingId !== null}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#CBD5E1] bg-white px-2 py-1 text-[11px] font-semibold text-[#0F294A] hover:border-[#0F294A] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {downloadingId === entry.data.monthId ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Download className="h-3 w-3" />
                    )}
                    <span>PDF</span>
                  </button>
                </div>
              </div>

              <SalarySlipPreview
                data={entry.data}
                calculations={entry.calculations}
                breakAfter={!isLast}
              />
            </div>
          );
        })}
      </div>

      {/* Optional Edit Details Modal */}
      <EditDetailsModal
        open={editModalOpen}
        editingMonthId={editingMonthId}
        onSelectEditingMonth={setEditingMonthId}
        slipData={activeEditingSlip}
        onClose={() => setEditModalOpen(false)}
        onResetAll={handleResetAll}
        onUpdateCompany={handleUpdateCompany}
        onUpdateEmployee={handleUpdateEmployee}
        onUpdateAttendance={handleUpdateAttendance}
        onUpdateEarnings={handleUpdateEarnings}
        onUpdateDeductions={handleUpdateDeductions}
        onUpdateEmployerContributions={handleUpdateEmployerContributions}
        onUpdateActualCredited={handleUpdateActualCredited}
      />
    </div>
  );
}
