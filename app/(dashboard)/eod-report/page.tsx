import { redirect } from "next/navigation";
import { EodReportPage } from "@/components/dashboard/EodReportPage";
import { getTodayISTDateString } from "@/lib/daily-operations/helpers";
import { getAuthenticatedSession } from "@/lib/security/auth";
import { canManageVehicles } from "@/lib/vehicles/helpers";

export default async function EodReportRoutePage() {
  const user = await getAuthenticatedSession();
  if (!user) {
    redirect("/login");
  }

  return (
    <EodReportPage
      isHubScoped={canManageVehicles(user.role)}
      userHubName={user.hubName ?? ""}
      initialDate={getTodayISTDateString()}
    />
  );
}
