import { redirect } from "next/navigation";
import { VehiclesPage } from "@/components/dashboard/VehiclesPage";
import { getAuthenticatedSession } from "@/lib/security/auth";
import { canManageVehicles } from "@/lib/vehicles/helpers";

export default async function VehiclesRoutePage() {
  const user = await getAuthenticatedSession();
  if (!user) {
    redirect("/login");
  }

  return (
    <VehiclesPage
      canManage={canManageVehicles(user.role)}
      userHubName={user.hubName ?? ""}
    />
  );
}
