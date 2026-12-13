import { NextResponse, type NextRequest } from "next/server";
import { connectDB } from "@/lib/db/mongodb";
import { getAuthenticatedSession } from "@/lib/security/auth";
import {
  adminFormSchema,
  extractAdminFieldErrors,
  type AdminRecord,
} from "@/lib/validations/admin";
import { Admin } from "@/models/Admin";

function serializeAdmin(doc: {
  _id: unknown;
  name: string;
  email: string;
  phone: string;
  role: AdminRecord["role"];
  status: AdminRecord["status"];
  createdAt?: Date;
}): AdminRecord {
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

export async function GET() {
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

    await connectDB();
    const docs = await Admin.find().sort({ createdAt: -1 }).lean();

    return NextResponse.json({
      admins: docs.map((doc) => serializeAdmin(doc)),
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to load admin records." },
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
    if (session.role !== "super_admin") {
      return NextResponse.json(
        { error: "Forbidden: Super Admin access required." },
        { status: 403 }
      );
    }

    const body: unknown = await request.json().catch(() => null);
    const parsed = adminFormSchema.safeParse(body);

    if (!parsed.success) {
      const fieldErrors = extractAdminFieldErrors(parsed.error.issues);
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Please fix validation errors.",
          fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, phone, password, status } = parsed.data;
    const normalizedPhone = phone.replace(/\s+/g, " ").trim();

    await connectDB();

    const existingEmail = await Admin.findOne({ email }).lean();
    if (existingEmail) {
      return NextResponse.json(
        {
          error: "An admin with this email already exists.",
          fieldErrors: { email: "This email is already registered." },
        },
        { status: 409 }
      );
    }

    const existingPhone = await Admin.findOne({
      phone: normalizedPhone,
    }).lean();
    if (existingPhone) {
      return NextResponse.json(
        {
          error: "An admin with this phone number already exists.",
          fieldErrors: { phone: "This phone number is already registered." },
        },
        { status: 409 }
      );
    }

    const created = await Admin.create({
      name,
      email,
      phone: normalizedPhone,
      password,
      role: "Admin",
      status,
      createdBy: session.id,
    });

    return NextResponse.json(
      { admin: serializeAdmin(created) },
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
      { error: "Unable to create admin." },
      { status: 500 }
    );
  }
}
