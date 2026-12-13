import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const RefreshSessionSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      required: true,
      unique: true,
    },
    userType: {
      type: String,
      enum: ["super_admin", "admin", "user"],
      required: true,
      default: "super_admin",
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
    revokedAt: {
      type: Date,
      default: null,
    },
    userAgent: {
      type: String,
      default: "",
    },
    ipAddress: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

export type RefreshSessionDocument = InferSchemaType<
  typeof RefreshSessionSchema
> & {
  _id: mongoose.Types.ObjectId;
};

export const RefreshSession: Model<RefreshSessionDocument> =
  (mongoose.models.RefreshSession as Model<RefreshSessionDocument>) ||
  mongoose.model<RefreshSessionDocument>(
    "RefreshSession",
    RefreshSessionSchema
  );
