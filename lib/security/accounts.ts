import "server-only";
import { Admin } from "@/models/Admin";
import { SuperAdmin } from "@/models/SuperAdmin";
import { User } from "@/models/User";

/**
 * Checks whether an email already belongs to any login-capable account
 * (SuperAdmin, Admin, or User) so authentication lookup stays unambiguous.
 */
export async function isEmailInUseAcrossAccounts(
  email: string,
  excludeUserId?: string
): Promise<boolean> {
  const userQuery = excludeUserId
    ? { email, _id: { $ne: excludeUserId } }
    : { email };

  const [superAdmin, admin, user] = await Promise.all([
    SuperAdmin.findOne({ email }).select("_id").lean(),
    Admin.findOne({ email }).select("_id").lean(),
    User.findOne(userQuery).select("_id").lean(),
  ]);

  return Boolean(superAdmin || admin || user);
}
