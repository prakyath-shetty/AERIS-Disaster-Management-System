import Incident from "../models/Incident.js";
import User from "../models/User.js";
export const createSOS = async (req, res) => {
    try {
        const { latitude, longitude, disasterType, description, source, } = req.body;
        const incident = await Incident.create({
            incidentId: `AERIS-${Date.now()}`,
            latitude,
            longitude,
            disasterType,
            description,
            source: source || "app",
        });
        res.status(201).json({
            success: true,
            data: incident,
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to create SOS",
        });
    }
};
export const getIncidents = async (req, res) => {
    try {
        const incidents = await Incident.find().sort({
            createdAt: -1,
        });
        res.status(200).json({
            success: true,
            count: incidents.length,
            data: incidents,
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch incidents",
        });
    }
};
export const updateIncidentStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, authorityNote } = req.body;
        const currentUser = await User.findById(req.user?.id);
        const incident = await Incident.findByIdAndUpdate(id, {
            status,
            assignedTo: currentUser?.name,
            updatedBy: currentUser?.name,
            authorityNote,
        }, { new: true });
        if (!incident) {
            return res.status(404).json({
                success: false,
                message: "Incident not found",
            });
        }
        res.status(200).json({
            success: true,
            data: incident,
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Failed to update incident",
        });
    }
};
//# sourceMappingURL=incidentController.js.map