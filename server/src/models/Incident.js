import mongoose, { Document, Schema } from "mongoose";
const IncidentSchema = new Schema({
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
}, {
    timestamps: true,
});
const Incident = mongoose.model("Incident", IncidentSchema);
export default Incident;
//# sourceMappingURL=Incident.js.map