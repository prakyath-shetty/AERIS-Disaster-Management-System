import mongoose, { Document, Schema, Types } from "mongoose";

export interface IEmergencyResource extends Document {
  resourceId: string;
  name: string;

  type:
    | "ambulance"
    | "fire_truck"
    | "police_vehicle"
    | "rescue_team"
    | "boat";

  department:
    | "medical"
    | "fire"
    | "police"
    | "disaster";

  status:
    | "available"
    | "dispatched"
    | "maintenance";

  latitude: number;
  longitude: number;

  assignedIncident?: Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

const EmergencyResourceSchema = new Schema(
  {
    resourceId: {
      type: String,
      unique: true,
      required: true,
    },

    name: {
      type: String,
      required: true,
    },

    type: {
      type: String,
      enum: [
        "ambulance",
        "fire_truck",
        "police_vehicle",
        "rescue_team",
        "boat",
      ],
      required: true,
    },

    department: {
      type: String,
      enum: [
        "medical",
        "fire",
        "police",
        "disaster",
      ],
      required: true,
    },

    status: {
      type: String,
      enum: [
        "available",
        "dispatched",
        "maintenance",
      ],
      default: "available",
    },

    latitude: {
      type: Number,
      required: true,
    },

    longitude: {
      type: Number,
      required: true,
    },

    assignedIncident: {
      type: Schema.Types.ObjectId,
      ref: "Incident",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IEmergencyResource>(
  "EmergencyResource",
  EmergencyResourceSchema
);