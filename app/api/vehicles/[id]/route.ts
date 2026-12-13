import mongoose from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import { getAuthenticatedSession } from "@/lib/security/auth";
import {
  extractVehicleFieldErrors,
  vehicleFormSchema,
} from "@/lib/validations/vehicle";
import { canManageVehicles, serializeVehicle } from "@/lib/vehicles/helpers";
import { Hub } from "@/models/Hub";
import { User } from "@/models/User";
import { Vehicle } from "@/models/Vehicle";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageVehicles(session.role)) {
      return NextResponse.json(
        {
          error:
            "Forbidden: Only Hub Manager or Hub Operator can update vehicles.",
        },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        { error: "Invalid vehicle ID." },
        { status: 400 }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = vehicleFormSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Please check the submitted fields.",
          fieldErrors: extractVehicleFieldErrors(parsed.error.issues),
        },
        { status: 400 }
      );
    }

    await connectDB();

    const userDoc = await User.findById(session.id)
      .select("hub status")
      .lean();
    if (!userDoc || userDoc.status !== "Active" || !userDoc.hub) {
      return NextResponse.json(
        { error: "Your account is not assigned to an active hub." },
        { status: 403 }
      );
    }

    const vehicleDoc = await Vehicle.findById(id);
    if (!vehicleDoc) {
      return NextResponse.json(
        { error: "Vehicle not found." },
        { status: 404 }
      );
    }

    if (String(vehicleDoc.hub) !== String(userDoc.hub)) {
      return NextResponse.json(
        { error: "Forbidden: You can only edit vehicles in your assigned hub." },
        { status: 403 }
      );
    }

    if (vehicleDoc.isDeployed) {
      return NextResponse.json(
        {
          error:
            "Deployed vehicles must be returned, recovered, or exchanged from Daily Operations.",
        },
        { status: 409 }
      );
    }

    const normalizedVehicleNo = parsed.data.vehicleNo
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase();
    const normalizedChassisNo = parsed.data.chassisNo.trim().toUpperCase();

    const existingChassis = await Vehicle.findOne({
      chassisNo: normalizedChassisNo,
      _id: { $ne: id },
    }).lean();
    if (existingChassis) {
      return NextResponse.json(
        { error: "A vehicle with this Chassis No. already exists." },
        { status: 409 }
      );
    }

    if (normalizedVehicleNo.length > 0) {
      const existingVehicleNo = await Vehicle.findOne({
        vehicleNo: normalizedVehicleNo,
        _id: { $ne: id },
      }).lean();
      if (existingVehicleNo) {
        return NextResponse.json(
          { error: "A vehicle with this Vehicle No. already exists." },
          { status: 409 }
        );
      }
    }

    vehicleDoc.vehicleNo = normalizedVehicleNo;
    vehicleDoc.chassisNo = normalizedChassisNo;
    vehicleDoc.status = parsed.data.status;
    await vehicleDoc.save();

    const hubDoc = await Hub.findById(vehicleDoc.hub).select("hubName").lean();

    return NextResponse.json({
      vehicle: serializeVehicle(vehicleDoc, hubDoc?.hubName ?? ""),
    });
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      err.code === 11000
    ) {
      return NextResponse.json(
        { error: "Chassis No. or Vehicle No. is already registered." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Unable to update vehicle." },
      { status: 500 }
    );
  }
}
