import mongoose from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import { isEmailInUseAcrossAccounts } from "@/lib/security/accounts";
import { getAuthenticatedSession } from "@/lib/security/auth";
import { canManageUsers, serializeUser } from "@/lib/users/helpers";
import {
  extractUserFieldErrors,
  userStatusUpdateSchema,
  userUpdateSchema,
} from "@/lib/validations/user";
import { Hub } from "@/models/Hub";
import { User } from "@/models/User";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageUsers(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Only Super Admin or Admin can update users." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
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
      const parsedStatus = userStatusUpdateSchema.safeParse(body);
      if (!parsedStatus.success) {
        return NextResponse.json(
          { error: parsedStatus.error.issues[0]?.message ?? "Invalid status." },
          { status: 400 }
        );
      }

      const updated = await User.findByIdAndUpdate(
        id,
        { $set: { status: parsedStatus.data.status } },
        { returnDocument: "after" }
      )
        .populate("hub", "hubName")
        .lean();

      if (!updated) {
        return NextResponse.json(
          { error: "User not found." },
          { status: 404 }
        );
      }

      return NextResponse.json({ user: serializeUser(updated) });
    }

    const parsedUpdate = userUpdateSchema.safeParse(body);
    if (!parsedUpdate.success) {
      return NextResponse.json(
        {
          error:
            parsedUpdate.error.issues[0]?.message ??
            "Please check the submitted fields.",
          fieldErrors: extractUserFieldErrors(parsedUpdate.error.issues),
        },
        { status: 400 }
      );
    }

    const { name, email, phone, role, hubId, status, password } =
      parsedUpdate.data;
    const normalizedPhone = phone.replace(/\s+/g, " ").trim();

    if (!mongoose.Types.ObjectId.isValid(hubId)) {
      return NextResponse.json(
        { error: "Invalid hub selected." },
        { status: 400 }
      );
    }

    const hubDoc = await Hub.findById(hubId).lean();
    if (!hubDoc) {
      return NextResponse.json(
        { error: "Selected hub was not found." },
        { status: 404 }
      );
    }

    const emailTaken = await isEmailInUseAcrossAccounts(email, id);
    if (emailTaken) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const existingPhone = await User.findOne({
      phone: normalizedPhone,
      _id: { $ne: id },
    }).lean();
    if (existingPhone) {
      return NextResponse.json(
        { error: "A user with this phone number already exists." },
        { status: 409 }
      );
    }

    const userDoc = await User.findById(id).select("+password");
    if (!userDoc) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (
      hubDoc.status !== "Active" &&
      String(userDoc.hub ?? "") !== String(hubDoc._id)
    ) {
      return NextResponse.json(
        { error: "Selected hub is inactive. Please choose an active hub." },
        { status: 400 }
      );
    }

    userDoc.name = name;
    userDoc.email = email;
    userDoc.phone = normalizedPhone;
    userDoc.role = role;
    userDoc.hub = hubDoc._id;
    userDoc.status = status;
    if (password && password.length > 0) {
      userDoc.password = password;
    }

    await userDoc.save();

    return NextResponse.json({
      user: serializeUser(userDoc, hubDoc.hubName),
    });
  } catch (err) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      err.code === 11000
    ) {
      return NextResponse.json(
        { error: "Email or phone number is already registered." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Unable to update user." },
      { status: 500 }
    );
  }
}
