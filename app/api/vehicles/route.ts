import mongoose from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import { getAuthenticatedSession } from "@/lib/security/auth";
import {
  extractVehicleFieldErrors,
  vehicleFormSchema,
} from "@/lib/validations/vehicle";
import { canManageVehicles, serializeVehicle } from "@/lib/vehicles/helpers";
import "@/models/Hub";
import { User } from "@/models/User";
import { Vehicle } from "@/models/Vehicle";

interface PopulatedUserHub {
  _id: mongoose.Types.ObjectId | string;
  hubName: string;
  status: string;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();

    const scope = request.nextUrl.searchParams.get("scope");
    const filter: Record<string, unknown> = {};

    if (scope === "deployed") {
      filter.isDeployed = true;
    } else if (scope !== "all") {
      filter.isDeployed = { $ne: true };
    }

    if (canManageVehicles(session.role)) {
      const userDoc = await User.findById(session.id)
        .select("hub status")
        .lean();
      if (!userDoc || userDoc.status !== "Active" || !userDoc.hub) {
        return NextResponse.json({ vehicles: [] });
      }
      filter.hub = userDoc.hub;
    }

    const docs = await Vehicle.find(filter)
      .populate("hub", "hubName")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      vehicles: docs.map((doc) => serializeVehicle(doc)),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load vehicle records." },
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
    if (!canManageVehicles(session.role)) {
      return NextResponse.json(
        {
          error:
            "Forbidden: Only Hub Manager or Hub Operator can add vehicles.",
        },
        { status: 403 }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = vehicleFormSchema.safeParse(body);

    if (!parsed.success) {
      const fieldErrors = extractVehicleFieldErrors(parsed.error.issues);
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please fix validation errors.",
          fieldErrors,
        },
        { status: 400 }
      );
    }

    await connectDB();

    const userDoc = await User.findById(session.id)
      .populate("hub", "hubName status")
      .lean();

    if (!userDoc || userDoc.status !== "Active") {
      return NextResponse.json({ error: "Account inactive." }, { status: 403 });
    }

    const assignedHub = userDoc.hub as PopulatedUserHub | null | undefined;
    if (!assignedHub || !assignedHub._id) {
      return NextResponse.json(
        {
          error:
            "Your account is not assigned to any hub. Contact an Administrator.",
        },
        { status: 400 }
      );
    }
    if (assignedHub.status !== "Active") {
      return NextResponse.json(
        {
          error:
            "Your assigned hub is currently Inactive. Contact an Administrator.",
        },
        { status: 400 }
      );
    }

    const normalizedVehicleNo = parsed.data.vehicleNo
      .replace(/\s+/g, " ")
      .trim()
      .toUpperCase();
    const normalizedChassisNo = parsed.data.chassisNo.trim().toUpperCase();

    const existingChassis = await Vehicle.findOne({
      chassisNo: normalizedChassisNo,
    }).lean();
    if (existingChassis) {
      return NextResponse.json(
        {
          error: "A vehicle with this Chassis No. already exists.",
          fieldErrors: {
            chassisNo: "This Chassis No. is already registered.",
          },
        },
        { status: 409 }
      );
    }

    if (normalizedVehicleNo.length > 0) {
      const existingVehicleNo = await Vehicle.findOne({
        vehicleNo: normalizedVehicleNo,
      }).lean();
      if (existingVehicleNo) {
        return NextResponse.json(
          {
            error: "A vehicle with this Vehicle No. already exists.",
            fieldErrors: {
              vehicleNo: "This Vehicle No. is already registered.",
            },
          },
          { status: 409 }
        );
      }
    }

    const created = await Vehicle.create({
      vehicleNo: normalizedVehicleNo,
      chassisNo: normalizedChassisNo,
      hub: new mongoose.Types.ObjectId(String(assignedHub._id)),
      status: parsed.data.status,
      createdBy: userDoc._id,
      createdByName: userDoc.name,
      createdByRole: userDoc.role,
    });

    return NextResponse.json(
      { vehicle: serializeVehicle(created, assignedHub.hubName) },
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
        { error: "Chassis No. or Vehicle No. is already registered." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Unable to add vehicle." },
      { status: 500 }
    );
  }
}
