"use client";

import React, { useState } from "react";
import {
  Building2,
  IndianRupee,
  Landmark,
  User,
} from "lucide-react";
import { calculateSalarySlip, formatINR } from "@/data/salarySlipPresets";
import type {
  AttendanceDetails,
  CompanyDetails,
  EarningsBreakdown,
  EmployeeDeductions,
  EmployeeDetails,
  EmployerContributions,
  SalarySlipState,
} from "@/types/salarySlip";

interface SalarySlipEditorProps {
  data: SalarySlipState;
  onUpdateCompany: (patch: Partial<CompanyDetails>) => void;
  onUpdateEmployee: (patch: Partial<EmployeeDetails>) => void;
  onUpdateAttendance: (patch: Partial<AttendanceDetails>) => void;
  onUpdateEarnings: (patch: Partial<EarningsBreakdown>) => void;
  onUpdateDeductions: (patch: Partial<EmployeeDeductions>) => void;
  onUpdateEmployerContributions: (patch: Partial<EmployerContributions>) => void;
  onUpdateActualCredited: (value: number) => void;
}

type EditorTabId = "company" | "employee" | "earnings" | "statutory";

const EDITOR_TABS: Array<{
  id: EditorTabId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "company", label: "Company", Icon: Building2 },
  { id: "employee", label: "Employee", Icon: User },
  { id: "earnings", label: "Earnings", Icon: IndianRupee },
  { id: "statutory", label: "PF, ESI & Payout", Icon: Landmark },
];

export function SalarySlipEditor({
  data,
  onUpdateCompany,
  onUpdateEmployee,
  onUpdateAttendance,
  onUpdateEarnings,
  onUpdateDeductions,
  onUpdateEmployerContributions,
  onUpdateActualCredited,
}: SalarySlipEditorProps) {
  const [activeTab, setActiveTab] = useState<EditorTabId>("company");
  const calculations = calculateSalarySlip(data);

  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
      {/* Header */}
      <div className="border-b border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3">
        <h2 className="text-sm font-semibold text-[#0F294A]">
          Edit Salary Slip Details
        </h2>
        <p className="text-xs text-[#64748B]">
          All changes update the A4 preview and PDF calculations in real time.
        </p>
      </div>

      {/* Section Tabs */}
      <div className="grid grid-cols-2 border-b border-[#E5E7EB] bg-white sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
        {EDITOR_TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex cursor-pointer items-center justify-center gap-1.5 border-b-2 px-2.5 py-2.5 text-xs font-medium transition-colors ${
                isActive
                  ? "border-[#0F294A] bg-[#F1F5F9] font-semibold text-[#0F294A]"
                  : "border-transparent text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F294A]"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Form Fields */}
      <div className="space-y-4 p-4">
        {activeTab === "company" && (
          <div className="space-y-4">
            <TextField
              id="company-name"
              label="Company Name"
              value={data.company.name}
              placeholder="Enter company legal name"
              onChange={(value) => onUpdateCompany({ name: value })}
            />

            <div>
              <label
                htmlFor="company-address"
                className="mb-1.5 block text-xs font-medium text-[#334155]"
              >
                Company Address
              </label>
              <textarea
                id="company-address"
                rows={3}
                value={data.company.address}
                onChange={(e) => onUpdateCompany({ address: e.target.value })}
                placeholder="Enter registered office / hub address"
                className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F294A] focus:outline-none"
              />
            </div>
          </div>
        )}

        {activeTab === "employee" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <TextField
                id="emp-name"
                label="Employee Name"
                value={data.employee.name}
                onChange={(value) => onUpdateEmployee({ name: value })}
              />
              <TextField
                id="emp-id"
                label="Employee ID"
                value={data.employee.employeeId}
                onChange={(value) => onUpdateEmployee({ employeeId: value })}
              />
              <TextField
                id="emp-designation"
                label="Designation"
                value={data.employee.designation}
                onChange={(value) => onUpdateEmployee({ designation: value })}
              />
              <TextField
                id="emp-department"
                label="Department"
                value={data.employee.department}
                onChange={(value) => onUpdateEmployee({ department: value })}
              />
              <TextField
                id="emp-doj"
                label="Date of Joining"
                value={data.employee.dateOfJoining}
                onChange={(value) => onUpdateEmployee({ dateOfJoining: value })}
              />
              <TextField
                id="emp-bank-name"
                label="Bank Name"
                value={data.employee.bankName}
                placeholder="Enter bank name"
                onChange={(value) => onUpdateEmployee({ bankName: value })}
              />
              <TextField
                id="emp-account-detail"
                label="Account Detail"
                value={data.employee.accountDetail}
                placeholder="Enter account number / detail"
                onChange={(value) => onUpdateEmployee({ accountDetail: value })}
              />
              <TextField
                id="emp-uan"
                label="UAN No"
                value={data.employee.uanNo}
                placeholder="Enter UAN number"
                onChange={(value) => onUpdateEmployee({ uanNo: value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-[#E5E7EB] pt-3">
              <NumberField
                id="att-total"
                label="Total Days"
                value={data.attendance.totalDays}
                step="1"
                max={31}
                onChange={(value) => onUpdateAttendance({ totalDays: value })}
              />
              <NumberField
                id="att-paid"
                label="Paid Days"
                value={data.attendance.paidDays}
                step="0.5"
                max={31}
                onChange={(value) => onUpdateAttendance({ paidDays: value })}
              />
            </div>
          </div>
        )}

        {activeTab === "earnings" && (
          <div className="space-y-3">
            <p className="text-xs text-[#64748B]">
              Edit monthly earning components. Gross Salary is automatically
              calculated as Basic + HRA + Special Allowance.
            </p>
            <NumberField
              id="earn-basic"
              label="Basic Salary (₹)"
              value={data.earnings.basicSalary}
              onChange={(value) => onUpdateEarnings({ basicSalary: value })}
            />
            <NumberField
              id="earn-hra"
              label="HRA (₹)"
              value={data.earnings.hra}
              onChange={(value) => onUpdateEarnings({ hra: value })}
            />
            <NumberField
              id="earn-special"
              label="Special Allowance (₹)"
              value={data.earnings.specialAllowance}
              onChange={(value) =>
                onUpdateEarnings({ specialAllowance: value })
              }
            />
          </div>
        )}

        {activeTab === "statutory" && (
          <div className="space-y-4">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-[#0F294A] uppercase">
                Employee Deductions
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <NumberField
                  id="ded-pf"
                  label="Employee PF (₹)"
                  value={data.employeeDeductions.employeePf}
                  onChange={(value) =>
                    onUpdateDeductions({ employeePf: value })
                  }
                />
                <NumberField
                  id="ded-esi"
                  label="Employee ESI (₹)"
                  value={data.employeeDeductions.employeeEsi}
                  onChange={(value) =>
                    onUpdateDeductions({ employeeEsi: value })
                  }
                />
              </div>
            </div>

            <div className="space-y-3 border-t border-[#E5E7EB] pt-3">
              <h3 className="text-xs font-semibold text-[#0F294A] uppercase">
                Employer Contributions (CTC)
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <NumberField
                  id="emp-pf"
                  label="Employer PF (₹)"
                  value={data.employerContributions.employerPf}
                  onChange={(value) =>
                    onUpdateEmployerContributions({ employerPf: value })
                  }
                />
                <NumberField
                  id="emp-esi"
                  label="Employer ESI (₹)"
                  value={data.employerContributions.employerEsi}
                  onChange={(value) =>
                    onUpdateEmployerContributions({ employerEsi: value })
                  }
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-[#E5E7EB] pt-3">
              <h3 className="text-xs font-semibold text-[#0F294A] uppercase">
                Actual Payout Recorded
              </h3>
              <NumberField
                id="actual-credited"
                label="Actual Salary Credited (₹)"
                value={data.actualSalaryCredited}
                onChange={onUpdateActualCredited}
              />
              <p className="text-[11px] text-[#64748B]">
                Kept separate from Calculated Net Salary (Gross − Deductions) so
                rounding or payout adjustments remain visible.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Live Totals Summary */}
      <div className="grid grid-cols-2 gap-3 border-t border-[#E5E7EB] bg-[#F8FAFC] px-4 py-3 text-xs sm:grid-cols-4">
        <div>
          <span className="block text-[11px] text-[#64748B]">Gross Salary</span>
          <span className="font-semibold tabular-nums text-[#0F172A]">
            {formatINR(calculations.grossSalary)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[#64748B]">
            Employer Contrib.
          </span>
          <span className="font-semibold tabular-nums text-[#0F172A]">
            {formatINR(calculations.totalEmployerContributions)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[#64748B]">Net Salary</span>
          <span className="font-semibold tabular-nums text-[#0F172A]">
            {formatINR(data.actualSalaryCredited)}
          </span>
        </div>
        <div>
          <span className="block text-[11px] text-[#64748B]">Total CTC</span>
          <span className="font-bold tabular-nums text-[#0F294A]">
            {formatINR(calculations.totalCtc)}
          </span>
        </div>
      </div>
    </div>
  );
}

function TextField({
  id,
  label,
  value,
  placeholder,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-medium text-[#334155]"
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0F294A] focus:outline-none"
      />
    </div>
  );
}

function NumberField({
  id,
  label,
  value,
  step = "0.01",
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  step?: string;
  max?: number;
  onChange: (value: number) => void;
}) {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState(String(value));

  const displayValue = focused ? draft : String(value);

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-medium text-[#334155]"
      >
        {label}
      </label>
      <input
        id={id}
        type="number"
        min={0}
        max={max}
        step={step}
        value={displayValue}
        onFocus={() => {
          setFocused(true);
          setDraft(String(value));
        }}
        onBlur={() => {
          setFocused(false);
        }}
        onChange={(e) => {
          const raw = e.target.value;
          setDraft(raw);
          if (raw.trim() === "") {
            onChange(0);
            return;
          }
          const parsed = Number(raw);
          if (Number.isFinite(parsed) && parsed >= 0) {
            onChange(max !== undefined ? Math.min(max, parsed) : parsed);
          }
        }}
        className="h-9 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm tabular-nums text-[#0F172A] focus:border-[#0F294A] focus:outline-none"
      />
    </div>
  );
}
