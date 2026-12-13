import mongoose, {
  Schema,
  type HydratedDocument,
  type InferSchemaType,
  type Model,
} from "mongoose";
import {
  VEHICLE_CREATOR_ROLES,
  VEHICLE_STATUSES,
} from "@/lib/validations/vehicle";

const VehicleSchema = new Schema(
  {
    vehicleNo: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    chassisNo: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
      minlength: 4,
      maxlength: 40,
    },
    hub: {
      type: Schema.Types.ObjectId,
      ref: "Hub",
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: VEHICLE_STATUSES,
      default: "RFD",
      required: true,
      index: true,
    },
    isDeployed: {
      type: Boolean,
      default: false,
      index: true,
    },
    activeAssignment: {
      partyType: {
        type: String,
        enum: ["Rider", "Vendor", "RSA"],
        default: null,
      },
      partyName: {
        type: String,
        trim: true,
        default: "",
      },
      partyPhone: {
        type: String,
        trim: true,
        default: "",
      },
      batchId: {
        type: String,
        trim: true,
        default: "",
      },
      deployedAt: {
        type: Date,
        default: null,
      },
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

export type VehicleRaw = InferSchemaType<typeof VehicleSchema>;
export type VehicleDocument = HydratedDocument<VehicleRaw>;

type VehicleModel = Model<VehicleRaw>;

export const Vehicle: VehicleModel =
  (mongoose.models.Vehicle as VehicleModel) ||
  mongoose.model<VehicleRaw, VehicleModel>("Vehicle", VehicleSchema);
