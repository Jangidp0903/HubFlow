import bcrypt from "bcryptjs";
import mongoose, {
  Schema,
  type HydratedDocument,
  type InferSchemaType,
  type Model,
} from "mongoose";
import { USER_ROLES, USER_STATUSES } from "@/lib/validations/user";

const BCRYPT_ROUNDS = 12;

export const USER_CREATOR_MODELS = ["SuperAdmin", "Admin"] as const;

const UserSchema = new Schema(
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
      enum: USER_ROLES,
      default: "Hub Operator",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: USER_STATUSES,
      default: "Active",
      required: true,
      index: true,
    },
    hub: {
      type: Schema.Types.ObjectId,
      ref: "Hub",
      default: null,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      required: true,
      refPath: "createdByModel",
    },
    createdByModel: {
      type: String,
      enum: USER_CREATOR_MODELS,
      required: true,
      immutable: true,
    },
    createdByName: {
      type: String,
      required: true,
      trim: true,
      immutable: true,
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

UserSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, BCRYPT_ROUNDS);
});

export interface UserMethods {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

export type UserRaw = InferSchemaType<typeof UserSchema>;
export type UserDocument = HydratedDocument<UserRaw, UserMethods>;

type UserModel = Model<UserRaw, object, UserMethods>;

UserSchema.methods.comparePassword = async function (
  this: UserDocument,
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User: UserModel =
  (mongoose.models.User as UserModel) ||
  mongoose.model<UserRaw, UserModel>("User", UserSchema);
