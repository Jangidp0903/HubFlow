import { redirect } from "next/navigation";
import { DailyOperationsPage } from "@/components/dashboard/DailyOperationsPage";
import { getTodayISTDateString } from "@/lib/daily-operations/helpers";
import { getAuthenticatedSession } from "@/lib/security/auth";
import { canManageVehicles } from "@/lib/vehicles/helpers";

export default async function DailyOperationsRoutePage() {
  const user = await getAuthenticatedSession();
  if (!user) {
    redirect("/login");
  }

  return (
    <DailyOperationsPage
      canManage={canManageVehicles(user.role)}
      userHubName={user.hubName ?? ""}
      initialDate={getTodayISTDateString()}
    />
  );
}
