import type { Metadata } from "next";
import { SalarySlipPage } from "@/components/dashboard/salary-slip/SalarySlipPage";

export const metadata: Metadata = {
  title: "Salary Slip | HubFlow Operations",
  description:
    "Corporate HR & Payroll Salary Slip generator with A4 portrait preview and PDF export",
};

export default function SalarySlipRoutePage() {
  return <SalarySlipPage />;
}
