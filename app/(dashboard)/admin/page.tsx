import { redirect } from "next/navigation";
import { AdminPage } from "@/components/dashboard/AdminPage";
import { getAuthenticatedSession } from "@/lib/security/auth";

export default async function AdminRoutePage() {
  const user = await getAuthenticatedSession();
  if (!user) {
    redirect("/login");
  }

  if (user.role !== "super_admin") {
    redirect("/");
  }

  return <AdminPage />;
}
