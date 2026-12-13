import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import {
  REFRESH_COOKIE_NAME,
  clearAuthCookies,
  hashToken,
  setAuthCookies,
} from "@/lib/security/auth";
import {
  mapUserRoleToAuthRole,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  type AuthRole,
} from "@/lib/security/tokens";
import { Admin } from "@/models/Admin";
import { RefreshSession } from "@/models/RefreshSession";
import { SuperAdmin } from "@/models/SuperAdmin";
import { User } from "@/models/User";

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const rawRefresh = cookieStore.get(REFRESH_COOKIE_NAME)?.value;

    if (!rawRefresh) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await verifyRefreshToken(rawRefresh);
    if (!payload?.sub) {
      await clearAuthCookies();
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }

    await connectDB();
    const tokenHash = hashToken(rawRefresh);
    const existingSession = await RefreshSession.findOne({ tokenHash });

    if (!existingSession) {
      await clearAuthCookies();
      return NextResponse.json({ error: "Session not found" }, { status: 401 });
    }

    if (existingSession.revokedAt) {
      await RefreshSession.updateMany(
        { userId: existingSession.userId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
      await clearAuthCookies();
      return NextResponse.json(
        { error: "Session compromised. Please sign in again." },
        { status: 401 }
      );
    }

    if (existingSession.expiresAt <= new Date()) {
      await clearAuthCookies();
      return NextResponse.json({ error: "Session expired" }, { status: 401 });
    }

    let role: AuthRole;
    let accountName: string;
    let accountEmail: string;

    if (existingSession.userType === "admin") {
      const adminDoc = await Admin.findById(existingSession.userId).lean();
      if (!adminDoc || adminDoc.status !== "Active") {
        await clearAuthCookies();
        return NextResponse.json({ error: "Account inactive" }, { status: 401 });
      }
      role = "admin";
      accountName = adminDoc.name;
      accountEmail = adminDoc.email;
    } else if (existingSession.userType === "user") {
      const userDoc = await User.findById(existingSession.userId).lean();
      if (!userDoc || userDoc.status !== "Active") {
        await clearAuthCookies();
        return NextResponse.json({ error: "Account inactive" }, { status: 401 });
      }
      role = mapUserRoleToAuthRole(userDoc.role);
      accountName = userDoc.name;
      accountEmail = userDoc.email;
    } else {
      const superAdminDoc = await SuperAdmin.findById(
        existingSession.userId
      ).lean();
      if (!superAdminDoc || !superAdminDoc.isActive) {
        await clearAuthCookies();
        return NextResponse.json({ error: "Account inactive" }, { status: 401 });
      }
      role = "super_admin";
      accountName = superAdminDoc.name;
      accountEmail = superAdminDoc.email;
    }

    const userId = String(existingSession.userId);
    const jti = randomUUID();

    const [newAccessToken, newRefreshToken] = await Promise.all([
      signAccessToken({
        sub: userId,
        role,
        name: accountName,
        email: accountEmail,
      }),
      signRefreshToken({ sub: userId, jti }),
    ]);

    existingSession.tokenHash = hashToken(newRefreshToken);
    existingSession.expiresAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    );
    existingSession.revokedAt = null;
    existingSession.userAgent = request.headers.get("user-agent") ?? "";
    existingSession.ipAddress =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";
    await existingSession.save();

    const isSecure =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https";

    await setAuthCookies(newAccessToken, newRefreshToken, isSecure);

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Unable to refresh session." },
      { status: 500 }
    );
  }
}
