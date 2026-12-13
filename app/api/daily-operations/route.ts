import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import {
  computeDailySummary,
  getTodayISTDateString,
  serializeDailyOperation,
} from "@/lib/daily-operations/helpers";
import { getAuthenticatedSession } from "@/lib/security/auth";
import { dailyOperationCreateSchema } from "@/lib/validations/dailyOperation";
import { canManageVehicles, serializeVehicle } from "@/lib/vehicles/helpers";
import { DailyOperation } from "@/models/DailyOperation";
import "@/models/Hub";
import { User } from "@/models/User";
import { Vehicle } from "@/models/Vehicle";

class OperationRequestError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string
  ) {
    super(message);
  }
}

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

    const rawDate = request.nextUrl.searchParams.get("date");
    const targetDate =
      rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate)
        ? rawDate
        : getTodayISTDateString();

    await connectDB();

    const canManage = canManageVehicles(session.role);
    const hubFilter: Record<string, unknown> = {};

    if (canManage) {
      const userDoc = await User.findById(session.id)
        .select("hub status")
        .lean();
      if (!userDoc || userDoc.status !== "Active" || !userDoc.hub) {
        return NextResponse.json({
          date: targetDate,
          summary: computeDailySummary([], []),
          operations: [],
          deployedVehicles: [],
          availableVehicles: [],
        });
      }
      hubFilter.hub = userDoc.hub;
    }

    const [operationDocs, deployedDocs, availableDocs] = await Promise.all([
      DailyOperation.find({ ...hubFilter, operationDate: targetDate })
        .populate("hub", "hubName")
        .sort({ createdAt: -1 })
        .lean(),
      Vehicle.find({ ...hubFilter, isDeployed: true })
        .populate("hub", "hubName")
        .sort({ "activeAssignment.deployedAt": -1, updatedAt: -1 })
        .lean(),
      canManage
        ? Vehicle.find({
            ...hubFilter,
            isDeployed: { $ne: true },
            status: "RFD",
          })
            .populate("hub", "hubName")
            .sort({ createdAt: -1 })
            .lean()
        : Promise.resolve([]),
    ]);

    const operations = operationDocs.map((doc) => serializeDailyOperation(doc));
    const deployedVehicles = deployedDocs.map((doc) => serializeVehicle(doc));
    const availableVehicles = availableDocs.map((doc) => serializeVehicle(doc));
    const summary = computeDailySummary(operations, deployedVehicles);

    return NextResponse.json({
      date: targetDate,
      summary,
      operations,
      deployedVehicles,
      availableVehicles,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load daily operations." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let dbSession: mongoose.ClientSession | null = null;

  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageVehicles(session.role)) {
      return NextResponse.json(
        {
          error:
            "Forbidden: Only Hub Manager or Hub Operator can record daily operations.",
        },
        { status: 403 }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = dailyOperationCreateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please check the form fields.",
        },
        { status: 400 }
      );
    }

    const {
      operationType,
      partyType,
      partyName,
      partyPhone,
      outgoingVehicleIds,
      incomingItems,
      newIncomingVehicles,
    } = parsed.data;

    const operationDate = getTodayISTDateString();
    const resolvedPartyName = partyType === "Vendor" ? partyName : "";
    const resolvedPartyPhone = partyType === "Vendor" ? partyPhone : "";

    const uniqueOutgoingIds = Array.from(new Set(outgoingVehicleIds));
    const uniqueIncomingMap = new Map(
      incomingItems.map((item) => [item.vehicleId, item])
    );
    const uniqueIncomingItems = Array.from(uniqueIncomingMap.values());

    for (const id of [
      ...uniqueOutgoingIds,
      ...uniqueIncomingItems.map((item) => item.vehicleId),
    ]) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return NextResponse.json(
          { error: "Invalid vehicle selected." },
          { status: 400 }
        );
      }
    }

    const seenNewChassis = new Set<string>();
    const seenNewVehicleNos = new Set<string>();
    const normalizedNewIncoming = newIncomingVehicles.map((entry) => {
      const vehicleNo = entry.vehicleNo
        .replace(/\s+/g, " ")
        .trim()
        .toUpperCase();
      const chassisNo = entry.chassisNo.trim().toUpperCase();

      if (seenNewChassis.has(chassisNo)) {
        throw new OperationRequestError(
          400,
          `Duplicate Chassis No. ${chassisNo} in new vehicles list.`
        );
      }
      seenNewChassis.add(chassisNo);

      if (vehicleNo.length > 0) {
        if (seenNewVehicleNos.has(vehicleNo)) {
          throw new OperationRequestError(
            400,
            `Duplicate Vehicle No. ${vehicleNo} in new vehicles list.`
          );
        }
        seenNewVehicleNos.add(vehicleNo);
      }

      return { vehicleNo, chassisNo, newStatus: entry.newStatus };
    });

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

    const hubObjectId = new mongoose.Types.ObjectId(String(assignedHub._id));
    const batchId = randomUUID();
    const now = new Date();

    dbSession = await mongoose.startSession();

    let createdOperationId: mongoose.Types.ObjectId | null = null;

    await dbSession.withTransaction(async () => {
      const items: Array<{
        direction: "OUT" | "IN";
        vehicle: mongoose.Types.ObjectId;
        vehicleNo: string;
        chassisNo: string;
        previousStatus: string;
        newStatus: string;
      }> = [];

      let totalOutCount = 0;
      let totalInCount = 0;

      if (
        operationType === "Return" ||
        operationType === "Recovery" ||
        operationType === "Exchange"
      ) {
        for (const incoming of uniqueIncomingItems) {
          const prevVehicle = await Vehicle.findOneAndUpdate(
            {
              _id: incoming.vehicleId,
              hub: hubObjectId,
              isDeployed: true,
            },
            {
              $set: {
                isDeployed: false,
                status: incoming.newStatus,
                activeAssignment: {
                  partyType: null,
                  partyName: "",
                  partyPhone: "",
                  batchId: "",
                  deployedAt: null,
                },
              },
            },
            { session: dbSession!, returnDocument: "before" }
          ).lean();

          if (!prevVehicle) {
            throw new OperationRequestError(
              409,
              "One or more incoming vehicles are not currently deployed in your hub."
            );
          }

          items.push({
            direction: "IN",
            vehicle: prevVehicle._id,
            vehicleNo: prevVehicle.vehicleNo,
            chassisNo: prevVehicle.chassisNo,
            previousStatus: prevVehicle.status,
            newStatus: incoming.newStatus,
          });
          totalInCount += 1;
        }
      }

      if (
        (operationType === "Return" || operationType === "Recovery") &&
        normalizedNewIncoming.length > 0
      ) {
        for (const entry of normalizedNewIncoming) {
          const existingChassis = await Vehicle.findOne({
            chassisNo: entry.chassisNo,
          })
            .session(dbSession!)
            .select("hub isDeployed vehicleNo chassisNo")
            .lean();

          if (existingChassis) {
            if (String(existingChassis.hub) !== String(hubObjectId)) {
              throw new OperationRequestError(
                409,
                `Vehicle ${entry.chassisNo} already belongs to another hub.`
              );
            }
            if (existingChassis.isDeployed) {
              throw new OperationRequestError(
                409,
                `${existingChassis.vehicleNo || entry.chassisNo} is already deployed — select it from the search list.`
              );
            }
            throw new OperationRequestError(
              409,
              `${existingChassis.vehicleNo || entry.chassisNo} is already in Vehicle Management (not deployed).`
            );
          }

          if (entry.vehicleNo.length > 0) {
            const existingVehicleNo = await Vehicle.findOne({
              vehicleNo: entry.vehicleNo,
            })
              .session(dbSession!)
              .select("hub isDeployed vehicleNo chassisNo")
              .lean();

            if (existingVehicleNo) {
              if (String(existingVehicleNo.hub) !== String(hubObjectId)) {
                throw new OperationRequestError(
                  409,
                  `Vehicle ${entry.vehicleNo} already belongs to another hub.`
                );
              }
              if (existingVehicleNo.isDeployed) {
                throw new OperationRequestError(
                  409,
                  `${entry.vehicleNo} is already deployed — select it from the search list.`
                );
              }
              throw new OperationRequestError(
                409,
                `${entry.vehicleNo} is already in Vehicle Management (not deployed).`
              );
            }
          }

          const [createdVehicle] = await Vehicle.create(
            [
              {
                vehicleNo: entry.vehicleNo,
                chassisNo: entry.chassisNo,
                hub: hubObjectId,
                status: entry.newStatus,
                isDeployed: false,
                createdBy: userDoc._id,
                createdByName: userDoc.name,
                createdByRole: userDoc.role,
              },
            ],
            { session: dbSession! }
          );

          items.push({
            direction: "IN",
            vehicle: createdVehicle._id,
            vehicleNo: createdVehicle.vehicleNo,
            chassisNo: createdVehicle.chassisNo,
            previousStatus: "New Entry",
            newStatus: entry.newStatus,
          });
          totalInCount += 1;
        }
      }

      if (operationType === "Deployment" || operationType === "Exchange") {
        for (const outId of uniqueOutgoingIds) {
          const prevVehicle = await Vehicle.findOneAndUpdate(
            {
              _id: outId,
              hub: hubObjectId,
              isDeployed: { $ne: true },
              status: "RFD",
            },
            {
              $set: {
                isDeployed: true,
                activeAssignment: {
                  partyType,
                  partyName: resolvedPartyName,
                  partyPhone: resolvedPartyPhone,
                  batchId,
                  deployedAt: now,
                },
              },
            },
            { session: dbSession!, returnDocument: "before" }
          ).lean();

          if (!prevVehicle) {
            const existing = await Vehicle.findById(outId)
              .session(dbSession!)
              .select("hub isDeployed status chassisNo vehicleNo")
              .lean();

            if (!existing || String(existing.hub) !== String(hubObjectId)) {
              throw new OperationRequestError(
                404,
                "Selected vehicle was not found in your assigned hub."
              );
            }
            if (existing.isDeployed) {
              throw new OperationRequestError(
                409,
                `${existing.vehicleNo || existing.chassisNo} is already deployed.`
              );
            }
            if (existing.status !== "RFD") {
              throw new OperationRequestError(
                400,
                `${existing.vehicleNo || existing.chassisNo} has status "${existing.status}". Only RFD vehicles can be deployed.`
              );
            }
            throw new OperationRequestError(
              409,
              "Unable to deploy one of the selected vehicles."
            );
          }

          items.push({
            direction: "OUT",
            vehicle: prevVehicle._id,
            vehicleNo: prevVehicle.vehicleNo,
            chassisNo: prevVehicle.chassisNo,
            previousStatus: prevVehicle.status,
            newStatus: "Deployed",
          });
          totalOutCount += 1;
        }
      }

      const [created] = await DailyOperation.create(
        [
          {
            operationType,
            partyType,
            partyName: resolvedPartyName,
            partyPhone: resolvedPartyPhone,
            hub: hubObjectId,
            operationDate,
            items,
            totalOutCount,
            totalInCount,
            createdBy: userDoc._id,
            createdByName: userDoc.name,
            createdByRole: userDoc.role,
          },
        ],
        { session: dbSession! }
      );

      createdOperationId = created._id;
    });

    const createdDoc = await DailyOperation.findById(createdOperationId).lean();
    if (!createdDoc) {
      return NextResponse.json(
        { error: "Unable to load created operation." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { operation: serializeDailyOperation(createdDoc, assignedHub.hubName) },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof OperationRequestError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode }
      );
    }

    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      err.code === 11000
    ) {
      return NextResponse.json(
        { error: "Vehicle No. or Chassis No. is already registered." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Unable to record daily operation." },
      { status: 500 }
    );
  } finally {
    if (dbSession) {
      await dbSession.endSession();
    }
  }
}
