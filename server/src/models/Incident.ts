import mongoose, { Document, Schema } from "mongoose";

export interface IIncident extends Document {
  incidentId: string;

  latitude: number;
  longitude: number;

  locationName?: string;

  source: "app" | "sms" | "offline";

  disasterType:
    | "flood"
    | "fire"
    | "medical"
    | "earthquake"
    | "other";

  severity: "low" | "medium" | "high" | "critical";
status:
  | "pending"
  | "verified"
  | "responding"
  | "resolved";

assignedTo?: string;

updatedBy?: string;

authorityNote?: string;

description?: string;
}

const IncidentSchema = new Schema<IIncident>(
  {
    incidentId: {
      type: String,
      required: true,
      unique: true,
    },

    latitude: {
      type: Number,
      required: true,
    },

    longitude: {
      type: Number,
      required: true,
    },

    locationName: {
      type: String,
      default: "",
    },

    source: {
      type: String,
      enum: ["app", "sms", "offline"],
      default: "app",
    },

    disasterType: {
      type: String,
      enum: [
        "flood",
        "fire",
        "medical",
        "earthquake",
        "other",
      ],
      default: "other",
    },

    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
    },

    status: {
      type: String,
      enum: [
        "pending",
        "verified",
        "responding",
        "resolved",
      ],
      default: "pending",
    },
    assignedTo: {
  type: String,
  default: null,
},

updatedBy: {
  type: String,
  default: null,
},
authorityNote: {
  type: String,
  default: "",
},

    description: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

const Incident = mongoose.model<IIncident>(
  "Incident",
  IncidentSchema
);

export default Incident;