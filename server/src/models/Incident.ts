import mongoose, { Document, Schema } from "mongoose";
import { Types } from "mongoose";
export interface IIncident extends Document {
  nearestHospital?: any;
nearestFireStation?: any;
nearestPoliceStation?: any;
nearestShelter?: any;
  incidentId: string;
communityConfidence: number;
  latitude: number;
  longitude: number;
reportCount?: number;
  locationName?: string;
deviceId: string;
priorityScore: number;
dispatchAuthorities?: string[];
dispatchPriority?: string;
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
 createdAt:Date;
 updatedAt:Date;
assignedTo?: Types.ObjectId;

updatedBy?: string;

authorityNote?: string;

description?: string;
recommendedResources?: string[];
nearestResources?: any[];
verification?: any;
aiSummary?: string;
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
     reportCount: {
  type: Number,
  default: 1,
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
    recommendedResources: {
  type: [String],
  default: [],
},
nearestResources: {
  type: Array,
  default: [],
},

verification: {
  type: Object,
  default: {},
},
aiSummary: {
  type: String,
  default: "",
},
deviceId: {
  type: String,
  default: "",
},
communityConfidence: {
  type: Number,
  default: 40,
},
priorityScore: {
  type: Number,
  default: 0,
},
nearestHospital: {
  type: Object,
  default: null,
},

nearestFireStation: {
  type: Object,
  default: null,
},

nearestPoliceStation: {
  type: Object,
  default: null,
},

nearestShelter: {
  type: Object,
  default: null,
},
dispatchAuthorities: {
  type: [String],
  default: [],
},

dispatchPriority: {
  type: String,
  default: "LOW",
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