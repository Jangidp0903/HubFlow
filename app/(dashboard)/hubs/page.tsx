import { redirect } from "next/navigation";
import { HubsPage } from "@/components/dashboard/HubsPage";
import { canManageHubs } from "@/lib/hubs/helpers";
import { getAuthenticatedSession } from "@/lib/security/auth";

export default async function HubsRoutePage() {
  const user = await getAuthenticatedSession();
  if (!user) {
    redirect("/login");
  }

  if (!canManageHubs(user.role)) {
    redirect("/");
  }

  return <HubsPage />;
}
