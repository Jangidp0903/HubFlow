import mongoose from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import {
  getTodayISTDateString,
  serializeDailyOperation,
} from "@/lib/daily-operations/helpers";
import { buildEodReportData } from "@/lib/eod-report/helpers";
import { getAuthenticatedSession } from "@/lib/security/auth";
import { canManageVehicles, serializeVehicle } from "@/lib/vehicles/helpers";
import { DailyOperation } from "@/models/DailyOperation";
import { Hub } from "@/models/Hub";
import { User } from "@/models/User";
import { Vehicle } from "@/models/Vehicle";

interface PopulatedUserHub {
  _id: mongoose.Types.ObjectId | string;
  hubName: string;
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

    const rawHubId = request.nextUrl.searchParams.get("hubId") ?? "";

    await connectDB();

    const isHubScopedUser = canManageVehicles(session.role);
    const hubFilter: Record<string, unknown> = {};
    let scopeHubId = "";
    let scopeHubName = "All Hubs";
    let hubOptions: Array<{ id: string; hubName: string }> = [];

    if (isHubScopedUser) {
      const userDoc = await User.findById(session.id)
        .populate("hub", "hubName")
        .select("hub status")
        .lean();

      const assignedHub = userDoc?.hub as PopulatedUserHub | null | undefined;
      if (!userDoc || userDoc.status !== "Active" || !assignedHub?._id) {
        return NextResponse.json({
          report: buildEodReportData({
            date: targetDate,
            scopeHubId: "",
            scopeHubName: "Unassigned Hub",
            hubs: [],
            operations: [],
            vehicles: [],
          }),
        });
      }

      scopeHubId = String(assignedHub._id);
      scopeHubName = assignedHub.hubName;
      hubFilter.hub = new mongoose.Types.ObjectId(scopeHubId);
      hubOptions = [{ id: scopeHubId, hubName: scopeHubName }];
    } else {
      const allHubDocs = await Hub.find()
        .select("hubName")
        .sort({ hubName: 1 })
        .lean();
      hubOptions = allHubDocs.map((h) => ({
        id: String(h._id),
        hubName: h.hubName,
      }));

      if (rawHubId && mongoose.Types.ObjectId.isValid(rawHubId)) {
        const matched = hubOptions.find((h) => h.id === rawHubId);
        if (matched) {
          scopeHubId = matched.id;
          scopeHubName = matched.hubName;
          hubFilter.hub = new mongoose.Types.ObjectId(matched.id);
        }
      }
    }

    const [operationDocs, vehicleDocs] = await Promise.all([
      DailyOperation.find({ ...hubFilter, operationDate: targetDate })
        .populate("hub", "hubName")
        .sort({ createdAt: -1 })
        .lean(),
      Vehicle.find(hubFilter).populate("hub", "hubName").lean(),
    ]);

    const operations = operationDocs.map((doc) => serializeDailyOperation(doc));
    const vehicles = vehicleDocs.map((doc) => serializeVehicle(doc));

    const report = buildEodReportData({
      date: targetDate,
      scopeHubId,
      scopeHubName,
      hubs: hubOptions,
      operations,
      vehicles,
    });

    return NextResponse.json({ report });
  } catch {
    return NextResponse.json(
      { error: "Unable to generate EOD report." },
      { status: 500 }
    );
  }
}
