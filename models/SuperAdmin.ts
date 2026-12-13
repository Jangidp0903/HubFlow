import bcrypt from "bcryptjs";
import mongoose, {
  Schema,
  type HydratedDocument,
  type InferSchemaType,
  type Model,
} from "mongoose";

const BCRYPT_ROUNDS = 12;

const SuperAdminSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ["super_admin"],
      default: "super_admin",
      immutable: true,
    },
    isActive: {
      type: Boolean,
      default: true,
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

SuperAdminSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, BCRYPT_ROUNDS);
});

export interface SuperAdminMethods {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export type SuperAdminRaw = InferSchemaType<typeof SuperAdminSchema>;
export type SuperAdminDocument = HydratedDocument<
  SuperAdminRaw,
  SuperAdminMethods
>;

type SuperAdminModel = Model<SuperAdminRaw, object, SuperAdminMethods>;

SuperAdminSchema.methods.comparePassword = async function (
  this: SuperAdminDocument,
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const SuperAdmin: SuperAdminModel =
  (mongoose.models.SuperAdmin as SuperAdminModel) ||
  mongoose.model<SuperAdminRaw, SuperAdminModel>(
    "SuperAdmin",
    SuperAdminSchema
  );
