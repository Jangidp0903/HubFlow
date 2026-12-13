import { redirect } from "next/navigation";
import { UsersPage } from "@/components/dashboard/UsersPage";
import { getAuthenticatedSession } from "@/lib/security/auth";
import { canManageUsers } from "@/lib/users/helpers";

export default async function UsersRoutePage() {
  const user = await getAuthenticatedSession();
  if (!user) {
    redirect("/login");
  }

  if (!canManageUsers(user.role)) {
    redirect("/");
  }

  return <UsersPage />;
}
