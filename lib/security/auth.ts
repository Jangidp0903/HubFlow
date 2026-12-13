import "server-only";
import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/db/mongodb";
import { Admin } from "@/models/Admin";
import "@/models/Hub";
import { RefreshSession } from "@/models/RefreshSession";
import { SuperAdmin } from "@/models/SuperAdmin";
import { User } from "@/models/User";
import {
  isAuthRole,
  mapUserRoleToAuthRole,
  verifyAccessToken,
  verifyRefreshToken,
  type AuthRole,
} from "@/lib/security/tokens";

export const ACCESS_COOKIE_NAME = "hf_access_token";
export const REFRESH_COOKIE_NAME = "hf_refresh_token";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: AuthRole;
  hubName?: string;
}

export function hashToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export async function setAuthCookies(
  accessToken: string,
  refreshToken: string,
  isSecure: boolean
): Promise<void> {
  const cookieStore = await cookies();

  cookieStore.set(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    secure: isSecure,
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60,
  });

  cookieStore.set(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: isSecure,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}

export async function clearAuthCookies(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ACCESS_COOKIE_NAME);
  cookieStore.delete(REFRESH_COOKIE_NAME);
}

export async function getAuthenticatedSession(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;

  let userId: string | null = null;
  let accountKind: "super_admin" | "admin" | "user" | null = null;

  if (accessToken) {
    const payload = await verifyAccessToken(accessToken);
    if (payload?.sub && isAuthRole(payload.role)) {
      userId = payload.sub;
      accountKind =
        payload.role === "super_admin"
          ? "super_admin"
          : payload.role === "admin"
            ? "admin"
            : "user";
    }
  }

  if (!userId && refreshToken) {
    const refreshPayload = await verifyRefreshToken(refreshToken);
    if (refreshPayload?.sub) {
      await connectDB();
      const sessionDoc = await RefreshSession.findOne({
        tokenHash: hashToken(refreshToken),
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      }).lean();

      if (sessionDoc) {
        userId = refreshPayload.sub;
        accountKind = sessionDoc.userType;
      }
    }
  }

  if (!userId || !accountKind) {
    return null;
  }

  await connectDB();

  if (accountKind === "admin") {
    const adminDoc = await Admin.findById(userId).lean();
    if (!adminDoc || adminDoc.status !== "Active") {
      return null;
    }

    return {
      id: String(adminDoc._id),
      name: adminDoc.name,
      email: adminDoc.email,
      role: "admin",
    };
  }

  if (accountKind === "user") {
    const userDoc = await User.findById(userId)
      .populate("hub", "hubName")
      .lean();
    if (!userDoc || userDoc.status !== "Active") {
      return null;
    }

    const populatedHub = userDoc.hub as { hubName?: string } | null | undefined;

    return {
      id: String(userDoc._id),
      name: userDoc.name,
      email: userDoc.email,
      role: mapUserRoleToAuthRole(userDoc.role),
      hubName: populatedHub?.hubName ?? undefined,
    };
  }

  const superAdminDoc = await SuperAdmin.findById(userId).lean();
  if (!superAdminDoc || !superAdminDoc.isActive) {
    return null;
  }

  return {
    id: String(superAdminDoc._id),
    name: superAdminDoc.name,
    email: superAdminDoc.email,
    role: "super_admin",
  };
}
