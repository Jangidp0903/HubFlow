import mongoose from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import { getAuthenticatedSession } from "@/lib/security/auth";
import {
  adminStatusUpdateSchema,
  adminUpdateSchema,
  extractAdminFieldErrors,
} from "@/lib/validations/admin";
import { Admin } from "@/models/Admin";

function serializeAdmin(doc: {
  _id: unknown;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  createdAt?: Date;
}) {
  return {
    id: String(doc._id),
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    role: doc.role,
    status: doc.status,
    createdAt: doc.createdAt
      ? doc.createdAt.toISOString()
      : new Date().toISOString(),
  };
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getAuthenticatedSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (session.role !== "super_admin") {
      return NextResponse.json(
        { error: "Forbidden: Super Admin access required." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid admin ID." }, { status: 400 });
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
      const parsedStatus = adminStatusUpdateSchema.safeParse(body);
      if (!parsedStatus.success) {
        return NextResponse.json(
          { error: parsedStatus.error.issues[0]?.message ?? "Invalid status." },
          { status: 400 }
        );
      }

      const updated = await Admin.findByIdAndUpdate(
        id,
        { $set: { status: parsedStatus.data.status } },
        { returnDocument: "after" }
      ).lean();

      if (!updated) {
        return NextResponse.json(
          { error: "Admin not found." },
          { status: 404 }
        );
      }

      return NextResponse.json({ admin: serializeAdmin(updated) });
    }

    const parsedUpdate = adminUpdateSchema.safeParse(body);
    if (!parsedUpdate.success) {
      return NextResponse.json(
        {
          error:
            parsedUpdate.error.issues[0]?.message ??
            "Please check the submitted fields.",
          fieldErrors: extractAdminFieldErrors(parsedUpdate.error.issues),
        },
        { status: 400 }
      );
    }

    const { name, email, phone, status, password } = parsedUpdate.data;
    const normalizedPhone = phone.replace(/\s+/g, " ").trim();

    const existingEmail = await Admin.findOne({
      email,
      _id: { $ne: id },
    }).lean();
    if (existingEmail) {
      return NextResponse.json(
        { error: "An admin with this email already exists." },
        { status: 409 }
      );
    }

    const existingPhone = await Admin.findOne({
      phone: normalizedPhone,
      _id: { $ne: id },
    }).lean();
    if (existingPhone) {
      return NextResponse.json(
        { error: "An admin with this phone number already exists." },
        { status: 409 }
      );
    }

    const adminDoc = await Admin.findById(id).select("+password");
    if (!adminDoc) {
      return NextResponse.json({ error: "Admin not found." }, { status: 404 });
    }

    adminDoc.name = name;
    adminDoc.email = email;
    adminDoc.phone = normalizedPhone;
    adminDoc.status = status;
    if (password && password.length > 0) {
      adminDoc.password = password;
    }

    await adminDoc.save();

    return NextResponse.json({ admin: serializeAdmin(adminDoc) });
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
      { error: "Unable to update admin." },
      { status: 500 }
    );
  }
}
