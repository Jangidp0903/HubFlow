import mongoose from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import { isEmailInUseAcrossAccounts } from "@/lib/security/accounts";
import { getAuthenticatedSession } from "@/lib/security/auth";
import { canManageUsers, serializeUser } from "@/lib/users/helpers";
import {
  extractUserFieldErrors,
  userFormSchema,
} from "@/lib/validations/user";
import { Hub } from "@/models/Hub";
import { User } from "@/models/User";

export async function GET() {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!canManageUsers(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Only Super Admin or Admin can access users." },
        { status: 403 }
      );
    }

    await connectDB();
    const docs = await User.find()
      .populate("hub", "hubName")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      users: docs.map((doc) => serializeUser(doc)),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load user records." },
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
    if (!canManageUsers(session.role)) {
      return NextResponse.json(
        { error: "Forbidden: Only Super Admin or Admin can create users." },
        { status: 403 }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = userFormSchema.safeParse(body);

    if (!parsed.success) {
      const fieldErrors = extractUserFieldErrors(parsed.error.issues);
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please fix validation errors.",
          fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, phone, role, hubId, status, password } = parsed.data;
    const normalizedPhone = phone.replace(/\s+/g, " ").trim();

    if (!mongoose.Types.ObjectId.isValid(hubId)) {
      return NextResponse.json(
        {
          error: "Invalid hub selected.",
          fieldErrors: { hubId: "Please select a valid hub." },
        },
        { status: 400 }
      );
    }

    await connectDB();

    const hubDoc = await Hub.findById(hubId).lean();
    if (!hubDoc) {
      return NextResponse.json(
        {
          error: "Selected hub was not found.",
          fieldErrors: { hubId: "Selected hub does not exist." },
        },
        { status: 404 }
      );
    }
    if (hubDoc.status !== "Active") {
      return NextResponse.json(
        {
          error: "Selected hub is inactive. Please choose an active hub.",
          fieldErrors: { hubId: "Selected hub is inactive." },
        },
        { status: 400 }
      );
    }

    const emailTaken = await isEmailInUseAcrossAccounts(email);
    if (emailTaken) {
      return NextResponse.json(
        {
          error: "An account with this email already exists.",
          fieldErrors: { email: "This email is already registered." },
        },
        { status: 409 }
      );
    }

    const existingPhone = await User.findOne({
      phone: normalizedPhone,
    }).lean();
    if (existingPhone) {
      return NextResponse.json(
        {
          error: "A user with this phone number already exists.",
          fieldErrors: { phone: "This phone number is already registered." },
        },
        { status: 409 }
      );
    }

    const createdByModel =
      session.role === "super_admin" ? "SuperAdmin" : "Admin";

    const created = await User.create({
      name,
      email,
      phone: normalizedPhone,
      password,
      role,
      hub: hubDoc._id,
      status,
      createdBy: new mongoose.Types.ObjectId(session.id),
      createdByModel,
      createdByName: session.name,
    });

    return NextResponse.json(
      { user: serializeUser(created, hubDoc.hubName) },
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
        { error: "Email or phone number is already registered." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Unable to create user." },
      { status: 500 }
    );
  }
}
