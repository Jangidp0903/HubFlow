import mongoose from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import {
  canManageHubs,
  escapeHubRegex,
  serializeHub,
} from "@/lib/hubs/helpers";
import { getAuthenticatedSession } from "@/lib/security/auth";
import {
  hubFormSchema,
  hubStatusUpdateSchema,
} from "@/lib/validations/hub";
import { Hub } from "@/models/Hub";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageHubs(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Only Super Admin or Admin can update hubs." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid hub ID." }, { status: 400 });
    }

    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    await connectDB();

    const keys = Object.keys(body as Record<string, unknown>);
    const isStatusOnly = keys.length === 1 && keys[0] === "status";

    if (isStatusOnly) {
      const parsedStatus = hubStatusUpdateSchema.safeParse(body);
      if (!parsedStatus.success) {
        return NextResponse.json(
          { error: parsedStatus.error.issues[0]?.message ?? "Invalid status." },
          { status: 400 }
        );
      }

      const updated = await Hub.findByIdAndUpdate(
        id,
        { $set: { status: parsedStatus.data.status } },
        { returnDocument: "after" }
      ).lean();

      if (!updated) {
        return NextResponse.json({ error: "Hub not found." }, { status: 404 });
      }

      return NextResponse.json({ hub: serializeHub(updated) });
    }

    const parsedUpdate = hubFormSchema.safeParse(body);
    if (!parsedUpdate.success) {
      return NextResponse.json(
        {
          error:
            parsedUpdate.error.issues[0]?.message ??
            "Please check the submitted fields.",
        },
        { status: 400 }
      );
    }

    const normalizedHubName = parsedUpdate.data.hubName
      .replace(/\s+/g, " ")
      .trim();
    const normalizedLocation = parsedUpdate.data.hubLocation
      .replace(/\s+/g, " ")
      .trim();

    const existingHub = await Hub.findOne({
      hubName: {
        $regex: new RegExp(`^${escapeHubRegex(normalizedHubName)}$`, "i"),
      },
      _id: { $ne: id },
    }).lean();

    if (existingHub) {
      return NextResponse.json(
        { error: "A hub with this name already exists." },
        { status: 409 }
      );
    }

    const updated = await Hub.findByIdAndUpdate(
      id,
      {
        $set: {
          hubName: normalizedHubName,
          hubLocation: normalizedLocation,
          status: parsedUpdate.data.status,
        },
      },
      { returnDocument: "after" }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Hub not found." }, { status: 404 });
    }

    return NextResponse.json({ hub: serializeHub(updated) });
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
      { error: "Unable to update hub." },
      { status: 500 }
    );
  }
}
