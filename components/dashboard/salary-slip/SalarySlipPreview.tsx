"use client";

import React from "react";
import { formatINR, formatIndianNumber } from "@/data/salarySlipPresets";
import type { SalaryCalculations, SalarySlipState } from "@/types/salarySlip";

interface SalarySlipPreviewProps {
  data: SalarySlipState;
  calculations: SalaryCalculations;
  breakAfter?: boolean;
}

export function SalarySlipPreview({
  data,
  calculations,
  breakAfter = false,
}: SalarySlipPreviewProps) {
  const hasCompanyName = data.company.name.trim().length > 0;
  const hasCompanyAddress = data.company.address.trim().length > 0;

  return (
    <article
      aria-label={`Salary Slip for ${data.monthLabel}`}
      className={`salary-slip-sheet mx-auto w-full max-w-[794px] bg-white text-[#111827] print:min-h-[297mm] print:w-[210mm] print:max-w-none ${
        breakAfter ? "print:break-after-page" : ""
      }`}
    >
      <div className="p-4 sm:p-8 print:p-[12mm]">
        {/* Simple Header */}
        <header className="flex flex-col justify-between gap-2 border-b border-[#D1D5DB] pb-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <h2
              className={`text-base font-bold ${
                hasCompanyName ? "text-[#111827]" : "text-[#6B7280]"
              }`}
            >
              {hasCompanyName
                ? data.company.name.trim()
                : "Employer / Company Name"}
            </h2>
            <p
              className={`mt-0.5 max-w-sm whitespace-pre-line text-xs ${
                hasCompanyAddress ? "text-[#4B5563]" : "text-[#9CA3AF]"
              }`}
            >
              {hasCompanyAddress
                ? data.company.address.trim()
                : "Registered Office Address"}
            </p>
          </div>

          <div className="shrink-0 text-left sm:text-right">
            <h1 className="text-base font-bold text-[#111827] uppercase">
              Salary Slip
            </h1>
            <p className="mt-0.5 text-xs text-[#374151]">{data.monthLabel}</p>
          </div>
        </header>

        {/* Employee, Attendance & Bank Details (5x2 Simple Table) */}
        <section className="mt-4 border border-[#D1D5DB]">
          <div className="grid grid-cols-1 divide-y divide-[#E5E7EB] text-xs sm:grid-cols-2 sm:divide-y-0">
            <div className="divide-y divide-[#E5E7EB] sm:border-r sm:border-[#D1D5DB]">
              <InfoRow label="Employee Name" value={data.employee.name} bold />
              <InfoRow label="Employee ID" value={data.employee.employeeId} />
              <InfoRow label="Designation" value={data.employee.designation} />
              <InfoRow label="Department" value={data.employee.department} />
              <InfoRow
                label="Date of Joining"
                value={data.employee.dateOfJoining}
              />
            </div>
            <div className="divide-y divide-[#E5E7EB]">
              <InfoRow
                label="Total Days"
                value={formatIndianNumber(data.attendance.totalDays)}
              />
              <InfoRow
                label="Paid Days"
                value={formatIndianNumber(data.attendance.paidDays)}
              />
              <InfoRow label="Bank Name" value={data.employee.bankName} />
              <InfoRow
                label="Account Detail"
                value={data.employee.accountDetail}
              />
              <InfoRow label="UAN No" value={data.employee.uanNo} />
            </div>
          </div>
        </section>

        {/* Simple Single Vertical Salary Table */}
        <section className="mt-4 border border-[#D1D5DB]">
          {/* Earnings */}
          <div className="flex items-center justify-between border-b border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-xs font-semibold text-[#111827] uppercase sm:px-3.5">
            <span>Earnings</span>
            <span>Amount (₹)</span>
          </div>
          <div className="divide-y divide-[#E5E7EB] text-xs">
            <AmountRow
              label="Basic Salary"
              amount={formatINR(data.earnings.basicSalary)}
            />
            <AmountRow label="HRA" amount={formatINR(data.earnings.hra)} />
            <AmountRow
              label="Special Allowance"
              amount={formatINR(data.earnings.specialAllowance)}
            />
          </div>
          <div className="flex items-center justify-between border-t border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-xs font-semibold text-[#111827] sm:px-3.5">
            <span>Gross Salary</span>
            <span className="tabular-nums">
              {formatINR(calculations.grossSalary)}
            </span>
          </div>

          {/* Employee Deductions */}
          <div className="flex items-center justify-between border-y border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-xs font-semibold text-[#111827] uppercase sm:px-3.5">
            <span>Employee Deductions</span>
            <span>Amount (₹)</span>
          </div>
          <div className="divide-y divide-[#E5E7EB] text-xs">
            <AmountRow
              label="Employee PF"
              amount={formatINR(data.employeeDeductions.employeePf)}
            />
            <AmountRow
              label="Employee ESI"
              amount={formatINR(data.employeeDeductions.employeeEsi)}
            />
          </div>
          <div className="flex items-center justify-between border-t border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-xs font-semibold text-[#111827] sm:px-3.5">
            <span>Total Deductions</span>
            <span className="tabular-nums">
              {formatINR(calculations.totalDeductions)}
            </span>
          </div>

          {/* Employer Contributions */}
          <div className="flex items-center justify-between border-y border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-xs font-semibold text-[#111827] uppercase sm:px-3.5">
            <span>Employer Contributions</span>
            <span>Amount (₹)</span>
          </div>
          <div className="divide-y divide-[#E5E7EB] text-xs">
            <AmountRow
              label="Employer PF"
              amount={formatINR(data.employerContributions.employerPf)}
            />
            <AmountRow
              label="Employer ESI"
              amount={formatINR(data.employerContributions.employerEsi)}
            />
          </div>
          <div className="flex items-center justify-between border-t border-[#D1D5DB] bg-[#F9FAFB] px-3 py-2 text-xs font-semibold text-[#111827] sm:px-3.5">
            <span>Total Employer Contribution</span>
            <span className="tabular-nums">
              {formatINR(calculations.totalEmployerContributions)}
            </span>
          </div>

          {/* Net Salary & Total CTC */}
          <div className="divide-y divide-[#D1D5DB] border-t border-[#D1D5DB] bg-[#F3F4F6]">
            <div className="flex items-center justify-between gap-3 px-3 py-3 text-sm font-bold text-[#111827] sm:px-3.5">
              <span>Net Salary</span>
              <span className="tabular-nums">
                {formatINR(data.actualSalaryCredited)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-bold text-[#111827] sm:px-3.5">
              <span>Total CTC </span>
              <span className="tabular-nums">
                {formatINR(calculations.totalCtc)}
              </span>
            </div>
          </div>
        </section>
      </div>
    </article>
  );
}

function InfoRow({
  label,
  value,
  bold = false,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 px-3 py-2 sm:items-center sm:px-3.5">
      <span className="shrink-0 text-[#4B5563]">{label}</span>
      <span
        className={`min-w-0 text-right break-words ${
          bold ? "font-semibold text-[#111827]" : "font-medium text-[#111827]"
        }`}
      >
        {value.trim() || "—"}
      </span>
    </div>
  );
}

function AmountRow({ label, amount }: { label: string; amount: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2 sm:px-3.5">
      <span className="text-[#374151]">{label}</span>
      <span className="shrink-0 font-medium tabular-nums text-[#111827]">{amount}</span>
    </div>
  );
}
