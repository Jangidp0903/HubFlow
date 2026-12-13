import mongoose, {
  Schema,
  type HydratedDocument,
  type InferSchemaType,
  type Model,
} from "mongoose";
import { HUB_STATUSES } from "@/lib/validations/hub";

export const HUB_CREATOR_MODELS = ["SuperAdmin", "Admin"] as const;

const HubSchema = new Schema(
  {
    hubName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    hubLocation: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    status: {
      type: String,
      enum: HUB_STATUSES,
      default: "Active",
      required: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      required: true,
      refPath: "createdByModel",
    },
    createdByModel: {
      type: String,
      enum: HUB_CREATOR_MODELS,
      required: true,
      immutable: true,
    },
    createdByName: {
      type: String,
      required: true,
      trim: true,
      immutable: true,
    },
  },
  {
    timestamps: true,
  }
);

export type HubRaw = InferSchemaType<typeof HubSchema>;
export type HubDocument = HydratedDocument<HubRaw>;

type HubModel = Model<HubRaw>;

export const Hub: HubModel =
  (mongoose.models.Hub as HubModel) || mongoose.model<HubRaw, HubModel>("Hub", HubSchema);
