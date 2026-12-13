export type SalaryMonthId = "sep-2026" | "oct-2026" | "nov-2026";

export interface CompanyDetails {
  name: string;
  address: string;
  logoDataUrl: string | null;
}

export interface EmployeeDetails {
  name: string;
  employeeId: string;
  designation: string;
  department: string;
  dateOfJoining: string;
  bankName: string;
  accountDetail: string;
  uanNo: string;
}

export interface AttendanceDetails {
  totalDays: number;
  paidDays: number;
  lopDays: number;
  lopNote: string;
}

export interface EarningsBreakdown {
  basicSalary: number;
  hra: number;
  specialAllowance: number;
}

export interface EmployeeDeductions {
  employeePf: number;
  employeeEsi: number;
}

export interface EmployerContributions {
  employerPf: number;
  employerEsi: number;
}

export interface SalarySlipMonthPreset {
  id: SalaryMonthId;
  label: string;
  shortLabel: string;
  salaryStructure: string;
  attendance: AttendanceDetails;
  earnings: EarningsBreakdown;
  employeeDeductions: EmployeeDeductions;
  employerContributions: EmployerContributions;
  actualSalaryCredited: number;
  /** Optional reference net from source breakdown when component rounding differs by 1 paisa */
  sourceCalculatedNetNote?: string;
}

export interface SalarySlipState {
  monthId: SalaryMonthId;
  monthLabel: string;
  salaryStructure: string;
  company: CompanyDetails;
  employee: EmployeeDetails;
  attendance: AttendanceDetails;
  earnings: EarningsBreakdown;
  employeeDeductions: EmployeeDeductions;
  employerContributions: EmployerContributions;
  actualSalaryCredited: number;
}

export interface SalaryCalculations {
  grossSalary: number;
  totalDeductions: number;
  calculatedNetSalary: number;
  totalEmployerContributions: number;
  totalCtc: number;
  creditedVariance: number;
}
