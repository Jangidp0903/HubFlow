import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import {
  REFRESH_COOKIE_NAME,
  clearAuthCookies,
  hashToken,
} from "@/lib/security/auth";
import { RefreshSession } from "@/models/RefreshSession";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get(REFRESH_COOKIE_NAME)?.value;

    if (refreshToken) {
      await connectDB();
      await RefreshSession.updateOne(
        { tokenHash: hashToken(refreshToken), revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }
  } catch {
    // Still clear client cookies if DB revocation fails
  }

  await clearAuthCookies();
  return NextResponse.json({ ok: true });
}
