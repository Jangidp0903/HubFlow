import type {
  CompanyDetails,
  EmployeeDetails,
  SalaryCalculations,
  SalaryMonthId,
  SalarySlipMonthPreset,
  SalarySlipState,
} from "@/types/salarySlip";

export const DEFAULT_EMPLOYEE_DETAILS: EmployeeDetails = {
  name: "PUNEET JANGID",
  employeeId: "PGRPL291",
  designation: "Hub Manager",
  department: "EV",
  dateOfJoining: "05 September 2026",
  bankName: "",
  accountDetail: "",
  uanNo: "",
};

export const DEFAULT_COMPANY_DETAILS: CompanyDetails = {
  name: "",
  address: "",
  logoDataUrl: null,
};

export const SALARY_MONTH_PRESETS: SalarySlipMonthPreset[] = [
  {
    id: "sep-2026",
    label: "September 2026",
    shortLabel: "Sep 2026",
    salaryStructure: "Previous Offer Letter Structure",
    attendance: {
      totalDays: 30,
      paidDays: 26,
      lopDays: 0,
      lopNote: "",
    },
    earnings: {
      basicSalary: 16034.2,
      hra: 6413.33,
      specialAllowance: 11299.6,
    },
    employeeDeductions: {
      employeePf: 1560.0,
      employeeEsi: 120.47,
    },
    employerContributions: {
      employerPf: 1690.0,
      employerEsi: 520.87,
    },
    actualSalaryCredited: 32070.0,
    sourceCalculatedNetNote: "₹32,066.67 in source breakdown (₹0.01 component rounding)",
  },
  {
    id: "oct-2026",
    label: "October 2026",
    shortLabel: "Oct 2026",
    salaryStructure: "Latest Payroll Structure",
    attendance: {
      totalDays: 30,
      paidDays: 30,
      lopDays: 0,
      lopNote: "",
    },
    earnings: {
      basicSalary: 18501.0,
      hra: 7400.0,
      specialAllowance: 12583.0,
    },
    employeeDeductions: {
      employeePf: 2220.0,
      employeeEsi: 139.0,
    },
    employerContributions: {
      employerPf: 2405.0,
      employerEsi: 601.0,
    },
    actualSalaryCredited: 36125.0,
  },
  {
    id: "nov-2026",
    label: "November 2026",
    shortLabel: "Nov 2026",
    salaryStructure: "Latest Payroll Structure",
    attendance: {
      totalDays: 30,
      paidDays: 28,
      lopDays: 2,
      lopNote: "Unpaid Leave",
    },
    earnings: {
      basicSalary: 17267.6,
      hra: 6906.67,
      specialAllowance: 11744.13,
    },
    employeeDeductions: {
      employeePf: 2072.0,
      employeeEsi: 129.73,
    },
    employerContributions: {
      employerPf: 2244.67,
      employerEsi: 560.93,
    },
    actualSalaryCredited: 33720.0,
  },
];

export function getMonthPreset(monthId: SalaryMonthId): SalarySlipMonthPreset {
  return (
    SALARY_MONTH_PRESETS.find((preset) => preset.id === monthId) ??
    SALARY_MONTH_PRESETS[0]
  );
}

export function createSalarySlipState(
  monthId: SalaryMonthId,
  company: CompanyDetails = DEFAULT_COMPANY_DETAILS,
  employee: EmployeeDetails = DEFAULT_EMPLOYEE_DETAILS
): SalarySlipState {
  const preset = getMonthPreset(monthId);
  return {
    monthId: preset.id,
    monthLabel: preset.label,
    salaryStructure: preset.salaryStructure,
    company: { ...company },
    employee: { ...employee },
    attendance: { ...preset.attendance },
    earnings: { ...preset.earnings },
    employeeDeductions: { ...preset.employeeDeductions },
    employerContributions: { ...preset.employerContributions },
    actualSalaryCredited: preset.actualSalaryCredited,
  };
}

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateSalarySlip(state: SalarySlipState): SalaryCalculations {
  const grossSalary = roundCurrency(
    state.earnings.basicSalary +
      state.earnings.hra +
      state.earnings.specialAllowance
  );

  const totalDeductions = roundCurrency(
    state.employeeDeductions.employeePf + state.employeeDeductions.employeeEsi
  );

  const calculatedNetSalary = roundCurrency(grossSalary - totalDeductions);

  const totalEmployerContributions = roundCurrency(
    state.employerContributions.employerPf +
      state.employerContributions.employerEsi
  );

  const totalCtc = roundCurrency(grossSalary + totalEmployerContributions);

  const creditedVariance = roundCurrency(
    state.actualSalaryCredited - calculatedNetSalary
  );

  return {
    grossSalary,
    totalDeductions,
    calculatedNetSalary,
    totalEmployerContributions,
    totalCtc,
    creditedVariance,
  };
}

const indianCurrencyFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const indianIntegerFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}₹${indianCurrencyFormatter.format(Math.abs(safe))}`;
}

export function formatIndianNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return indianIntegerFormatter.format(safe);
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function twoDigitsToWords(num: number): string {
  if (num === 0) return "";
  if (num < 20) return ONES[num];
  const ten = Math.floor(num / 10);
  const one = num % 10;
  return one ? `${TENS[ten]} ${ONES[one]}` : TENS[ten];
}

function integerToIndianWords(num: number): string {
  if (num === 0) return "Zero";

  const parts: string[] = [];
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const hundred = Math.floor((num % 1000) / 100);
  const remainder = num % 100;

  if (crore > 0) parts.push(`${integerToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitsToWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitsToWords(thousand)} Thousand`);
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (remainder > 0) parts.push(twoDigitsToWords(remainder));

  return parts.join(" ");
}

export function amountToIndianWords(amount: number): string {
  const safe = roundCurrency(Math.max(0, Number.isFinite(amount) ? amount : 0));
  const rupees = Math.floor(safe);
  const paise = Math.round((safe - rupees) * 100);

  const rupeeWords = `${integerToIndianWords(rupees)} ${
    rupees === 1 ? "Rupee" : "Rupees"
  }`;

  if (paise > 0) {
    return `${rupeeWords} and ${twoDigitsToWords(paise)} Paise Only`;
  }
  return `${rupeeWords} Only`;
}
