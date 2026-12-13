import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import { hashToken, setAuthCookies } from "@/lib/security/auth";
import { checkRateLimit, resetRateLimit } from "@/lib/security/rateLimit";
import {
  mapUserRoleToAuthRole,
  signAccessToken,
  signRefreshToken,
  type AuthRole,
} from "@/lib/security/tokens";
import { loginSchema } from "@/lib/security/validation";
import { Admin } from "@/models/Admin";
import { RefreshSession } from "@/models/RefreshSession";
import { SuperAdmin } from "@/models/SuperAdmin";
import { User } from "@/models/User";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

export async function POST(request: NextRequest) {
  try {
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "unknown";

    const body: unknown = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message ?? "Invalid login payload.",
        },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const rateKey = `${clientIp}:${email}`;
    const rateCheck = checkRateLimit(rateKey);

    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Too many login attempts. Try again in ${Math.ceil(
            rateCheck.retryAfterSeconds / 60
          )} minutes.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(rateCheck.retryAfterSeconds) },
        }
      );
    }

    await connectDB();

    const superAdmin = await SuperAdmin.findOne({ email }).select("+password");
    const admin = superAdmin
      ? null
      : await Admin.findOne({ email }).select("+password");
    const hubUser =
      superAdmin || admin
        ? null
        : await User.findOne({ email }).select("+password");

    const account = superAdmin ?? admin ?? hubUser;

    if (!account) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (superAdmin && !superAdmin.isActive) {
      return NextResponse.json(
        { error: "Account is inactive. Contact administrator." },
        { status: 403 }
      );
    }

    if (admin && admin.status !== "Active") {
      return NextResponse.json(
        { error: "Admin account is inactive. Contact Super Admin." },
        { status: 403 }
      );
    }

    if (hubUser && hubUser.status !== "Active") {
      return NextResponse.json(
        { error: "User account is inactive. Contact Administrator." },
        { status: 403 }
      );
    }

    if (account.lockedUntil && account.lockedUntil > new Date()) {
      return NextResponse.json(
        { error: "Account temporarily locked due to failed attempts." },
        { status: 423 }
      );
    }

    const passwordMatches = await account.comparePassword(password);
    if (!passwordMatches) {
      const nextAttempts = (account.failedLoginAttempts ?? 0) + 1;
      account.failedLoginAttempts = nextAttempts;
      if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
        account.lockedUntil = new Date(Date.now() + LOCK_DURATION_MS);
      }
      await account.save();

      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    account.failedLoginAttempts = 0;
    account.lockedUntil = null;
    account.lastLoginAt = new Date();
    await account.save();

    resetRateLimit(rateKey);

    const role: AuthRole = superAdmin
      ? "super_admin"
      : admin
        ? "admin"
        : mapUserRoleToAuthRole(hubUser!.role);
    const userType: "super_admin" | "admin" | "user" = superAdmin
      ? "super_admin"
      : admin
        ? "admin"
        : "user";

    const userId = String(account._id);
    const jti = randomUUID();

    const [accessToken, refreshToken] = await Promise.all([
      signAccessToken({
        sub: userId,
        role,
        name: account.name,
        email: account.email,
      }),
      signRefreshToken({ sub: userId, jti }),
    ]);

    await RefreshSession.findOneAndUpdate(
      { userId: account._id },
      {
        $set: {
          userType,
          tokenHash: hashToken(refreshToken),
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
          revokedAt: null,
          userAgent: request.headers.get("user-agent") ?? "",
          ipAddress: clientIp,
        },
      },
      { upsert: true, returnDocument: "after" }
    );

    const isSecure =
      request.nextUrl.protocol === "https:" ||
      request.headers.get("x-forwarded-proto") === "https";

    await setAuthCookies(accessToken, refreshToken, isSecure);

    return NextResponse.json({
      user: {
        id: userId,
        name: account.name,
        email: account.email,
        role,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Authentication service unavailable." },
      { status: 500 }
    );
  }
}
