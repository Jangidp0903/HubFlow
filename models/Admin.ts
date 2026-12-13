import bcrypt from "bcryptjs";
import mongoose, {
  Schema,
  type HydratedDocument,
  type InferSchemaType,
  type Model,
} from "mongoose";
import { ADMIN_ROLES, ADMIN_STATUSES } from "@/lib/validations/admin";

const BCRYPT_ROUNDS = 12;

const AdminSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ADMIN_ROLES,
      default: "Admin",
      required: true,
      immutable: true,
    },
    status: {
      type: String,
      enum: ADMIN_STATUSES,
      default: "Active",
      required: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "SuperAdmin",
      default: null,
    },
    failedLoginAttempts: {
      type: Number,
      default: 0,
    },
    lockedUntil: {
      type: Date,
      default: null,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

AdminSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, BCRYPT_ROUNDS);
});

export interface AdminMethods {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export type AdminRaw = InferSchemaType<typeof AdminSchema>;
export type AdminDocument = HydratedDocument<AdminRaw, AdminMethods>;

type AdminModel = Model<AdminRaw, object, AdminMethods>;

AdminSchema.methods.comparePassword = async function (
  this: AdminDocument,
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const Admin: AdminModel =
  (mongoose.models.Admin as AdminModel) ||
  mongoose.model<AdminRaw, AdminModel>("Admin", AdminSchema);
