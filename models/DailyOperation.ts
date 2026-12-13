import mongoose, {
  Schema,
  type HydratedDocument,
  type InferSchemaType,
  type Model,
} from "mongoose";
import {
  OPERATION_TYPES,
  PARTY_TYPES,
} from "@/lib/validations/dailyOperation";
import { VEHICLE_CREATOR_ROLES } from "@/lib/validations/vehicle";

const DailyOperationItemSchema = new Schema(
  {
    direction: {
      type: String,
      enum: ["OUT", "IN"],
      required: true,
    },
    vehicle: {
      type: Schema.Types.ObjectId,
      ref: "Vehicle",
      required: true,
    },
    vehicleNo: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    chassisNo: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    previousStatus: {
      type: String,
      required: true,
      trim: true,
    },
    newStatus: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const DailyOperationSchema = new Schema(
  {
    operationType: {
      type: String,
      enum: OPERATION_TYPES,
      required: true,
      index: true,
    },
    partyType: {
      type: String,
      enum: PARTY_TYPES,
      required: true,
      index: true,
    },
    partyName: {
      type: String,
      trim: true,
      default: "",
      maxlength: 80,
    },
    partyPhone: {
      type: String,
      trim: true,
      default: "",
    },
    hub: {
      type: Schema.Types.ObjectId,
      ref: "Hub",
      required: true,
      index: true,
    },
    operationDate: {
      type: String,
      required: true,
      index: true,
    },
    items: {
      type: [DailyOperationItemSchema],
      required: true,
      default: [],
    },
    totalOutCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalInCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdByName: {
      type: String,
      required: true,
      trim: true,
      immutable: true,
    },
    createdByRole: {
      type: String,
      enum: VEHICLE_CREATOR_ROLES,
      required: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
  }
);

DailyOperationSchema.index({ hub: 1, operationDate: -1, createdAt: -1 });

export type DailyOperationRaw = InferSchemaType<typeof DailyOperationSchema>;
export type DailyOperationDocument = HydratedDocument<DailyOperationRaw>;

type DailyOperationModel = Model<DailyOperationRaw>;

export const DailyOperation: DailyOperationModel =
  (mongoose.models.DailyOperation as DailyOperationModel) ||
  mongoose.model<DailyOperationRaw, DailyOperationModel>(
    "DailyOperation",
    DailyOperationSchema
  );
