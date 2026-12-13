import mongoose from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import {
  canManageHubs,
  escapeHubRegex,
  serializeHub,
} from "@/lib/hubs/helpers";
import { getAuthenticatedSession } from "@/lib/security/auth";
import { hubFormSchema } from "@/lib/validations/hub";
import { Hub } from "@/models/Hub";

export async function GET() {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageHubs(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Only Super Admin or Admin can access hubs." },
        { status: 403 }
      );
    }

    await connectDB();
    const docs = await Hub.find().sort({ createdAt: -1 }).lean();

    return NextResponse.json({
      hubs: docs.map((doc) => serializeHub(doc)),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load hub records." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageHubs(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Only Super Admin or Admin can create hubs." },
        { status: 403 }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = hubFormSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please fix validation errors.",
        },
        { status: 400 }
      );
    }

    const { hubName, hubLocation, status } = parsed.data;
    const normalizedHubName = hubName.replace(/\s+/g, " ").trim();
    const normalizedLocation = hubLocation.replace(/\s+/g, " ").trim();

    await connectDB();

    const existingHub = await Hub.findOne({
      hubName: {
        $regex: new RegExp(`^${escapeHubRegex(normalizedHubName)}$`, "i"),
      },
    }).lean();

    if (existingHub) {
      return NextResponse.json(
        { error: "A hub with this name already exists." },
        { status: 409 }
      );
    }

    const createdByModel =
      session.role === "super_admin" ? "SuperAdmin" : "Admin";

    const created = await Hub.create({
      hubName: normalizedHubName,
      hubLocation: normalizedLocation,
      status,
      createdBy: new mongoose.Types.ObjectId(session.id),
      createdByModel,
      createdByName: session.name,
    });

    return NextResponse.json(
      { hub: serializeHub(created) },
      { status: 201 }
    );
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      err.code === 11000
    ) {
      return NextResponse.json(
        { error: "A hub with this name already exists." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Unable to create hub." },
      { status: 500 }
    );
  }
}
