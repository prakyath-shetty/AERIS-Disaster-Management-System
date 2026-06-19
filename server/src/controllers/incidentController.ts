import type { Request, Response } from "express";
import Incident from "../models/Incident.js";
import User from "../models/User.js";
import type{ AuthRequest } from "../middleware/authMiddleware.js";
import axios from "axios";
export const createSOS = async (
  req: Request,
  res: Response
) => {
  try {
    const {
      latitude,
      longitude,
      disasterType,
      description,
      source,
    } = req.body;
let locationName = "";

try {
const geoResponse = await axios.get(
  "https://nominatim.openstreetmap.org/reverse",
  {
    params: {
      format: "json",
      lat: latitude,
      lon: longitude,
    },
    headers: {
      "User-Agent": "AERIS Disaster Management System",
    },
  }
);

locationName =
  geoResponse.data.display_name || "";

console.log(
  "Location Found:",
  locationName
);
} catch (error) {
  console.error(
    "Reverse Geocoding Failed:",
    error
  );
}
    const incident = await Incident.create({
      incidentId: `AERIS-${Date.now()}`,
      latitude,
      longitude,
       locationName,
      disasterType,
      description,
      source: source || "app",
    });

    res.status(201).json({
      success: true,
      data: incident,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to create SOS",
    });
  }
};

export const getIncidents = async (
  req: Request,
  res: Response
) => {
  try {
    const incidents = await Incident.find().sort({
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: incidents.length,
      data: incidents,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch incidents",
    });
  }
};
export const updateIncidentStatus = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { id } = req.params;
    const { status, authorityNote } = req.body;

    const currentUser = await User.findById(
      req.user?.id
    );

   const incident = await Incident.findByIdAndUpdate(
  id,
  {
    status,
    assignedTo: currentUser?.name,
    updatedBy: currentUser?.name,
    authorityNote,
  },
  { new: true }
);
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
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to update incident",
    });
  }
};