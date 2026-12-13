import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/security/auth";

export async function GET() {
  try {
    const user = await getAuthenticatedSession();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ user });
  } catch {
    return NextResponse.json(
      { error: "Unable to verify session." },
      { status: 500 }
    );
  }
}
