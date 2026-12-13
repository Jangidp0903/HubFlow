"use client";

import React from "react";
import { RotateCcw, X } from "lucide-react";
import { SalarySlipEditor } from "@/components/dashboard/salary-slip/SalarySlipEditor";
import { SALARY_MONTH_PRESETS } from "@/data/salarySlipPresets";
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

interface EditDetailsModalProps {
  open: boolean;
  editingMonthId: SalaryMonthId;
  onSelectEditingMonth: (monthId: SalaryMonthId) => void;
  slipData: SalarySlipState;
  onClose: () => void;
  onResetAll: () => void;
  onUpdateCompany: (patch: Partial<CompanyDetails>) => void;
  onUpdateEmployee: (patch: Partial<EmployeeDetails>) => void;
  onUpdateAttendance: (patch: Partial<AttendanceDetails>) => void;
  onUpdateEarnings: (patch: Partial<EarningsBreakdown>) => void;
  onUpdateDeductions: (patch: Partial<EmployeeDeductions>) => void;
  onUpdateEmployerContributions: (patch: Partial<EmployerContributions>) => void;
  onUpdateActualCredited: (value: number) => void;
}

export function EditDetailsModal({
  open,
  editingMonthId,
  onSelectEditingMonth,
  slipData,
  onClose,
  onResetAll,
  onUpdateCompany,
  onUpdateEmployee,
  onUpdateAttendance,
  onUpdateEarnings,
  onUpdateDeductions,
  onUpdateEmployerContributions,
  onUpdateActualCredited,
}: EditDetailsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Edit Salary Slip Details"
    >
      <div
        className="fixed inset-0 bg-[#0F172A]/45 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <div className="relative z-10 flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-[#CBD5E1] bg-white shadow-xl">
        {/* Modal Header */}
        <div className="flex shrink-0 items-start justify-between gap-2 border-b border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3 sm:items-center sm:px-5 sm:py-3.5">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#0F294A]">
              Company &amp; Salary Slip Details
            </h2>
            <p className="text-xs text-[#64748B]">
              Add company details/logo (shared across all 3 months) or adjust
              monthly figures.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onResetAll}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium whitespace-nowrap text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F294A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset All</span>
              <span className="sm:hidden">Reset</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[#E5E7EB] bg-white text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F294A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Month Selector inside Modal */}
        <div className="no-scrollbar flex shrink-0 items-center gap-2 overflow-x-auto border-b border-[#E5E7EB] bg-white px-4 py-2.5 sm:flex-wrap sm:px-5">
          <span className="shrink-0 text-xs font-medium text-[#64748B]">
            Editing Month:
          </span>
          {SALARY_MONTH_PRESETS.map((preset) => {
            const active = editingMonthId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectEditingMonth(preset.id)}
                className={`shrink-0 cursor-pointer rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? "border-[#0F294A] bg-[#0F294A] text-white"
                    : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#0F294A] hover:text-[#0F294A]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable Editor Body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 sm:p-4">
          <SalarySlipEditor
            data={slipData}
            onUpdateCompany={onUpdateCompany}
            onUpdateEmployee={onUpdateEmployee}
            onUpdateAttendance={onUpdateAttendance}
            onUpdateEarnings={onUpdateEarnings}
            onUpdateDeductions={onUpdateDeductions}
            onUpdateEmployerContributions={onUpdateEmployerContributions}
            onUpdateActualCredited={onUpdateActualCredited}
          />
        </div>

        {/* Modal Footer */}
        <div className="flex shrink-0 items-center justify-end border-t border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-md bg-[#0F294A] px-4 text-xs font-semibold text-white hover:bg-[#1E3A5F] sm:w-auto"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
