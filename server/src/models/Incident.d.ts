import mongoose, { Document } from "mongoose";
export interface IIncident extends Document {
    incidentId: string;
    latitude: number;
    longitude: number;
    locationName?: string;
    source: "app" | "sms" | "offline";
    disasterType: "flood" | "fire" | "medical" | "earthquake" | "other";
    severity: "low" | "medium" | "high" | "critical";
    status: "pending" | "verified" | "responding" | "resolved";
    assignedTo?: string;
    updatedBy?: string;
    authorityNote?: string;
    description?: string;
}
declare const Incident: mongoose.Model<IIncident, {}, {}, {}, mongoose.Document<unknown, {}, IIncident, {}, {}> & IIncident & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
}, any>;
export default Incident;
//# sourceMappingURL=Incident.d.ts.map