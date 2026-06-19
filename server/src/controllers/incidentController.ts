import type { Request, Response } from "express";
import Incident from "../models/Incident.js";
import User from "../models/User.js";
import type{ AuthRequest } from "../middleware/authMiddleware.js";
import axios from "axios";


import { findNearestResources }
from "../services/nearestResource.js";

import { findDuplicateIncident }
from "../services/duplicateDetector.js";

import { analyzeIncident }
from "../services/ollamaService.js";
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
    const duplicate =
  await findDuplicateIncident(
    latitude,
    longitude,
    disasterType
  );
if (duplicate) {

  duplicate.reportCount =
    (duplicate.reportCount || 1) + 1;

  await duplicate.save();

  return res.status(200).json({
    success: true,
    duplicate: true,
    message: "Existing incident updated",
    data: duplicate,
  });
}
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
}const rawAI =
  await analyzeIncident(description);

console.log("RAW AI:", rawAI);

const cleanedAI = rawAI
  .replace(/```json/g, "")
  .replace(/```/g, "")
  .trim();

console.log("CLEANED AI:", cleanedAI);

const jsonStart =
  cleanedAI.indexOf("{");

const jsonEnd =
  cleanedAI.lastIndexOf("}");

const jsonOnly =
  cleanedAI.substring(
    jsonStart,
    jsonEnd + 1
  );

console.log(
  "JSON ONLY:",
  jsonOnly
);

const aiResult =
  JSON.parse(jsonOnly);

const severity =
  aiResult.severity?.toLowerCase() ||
  "medium";

const verification = {
  verified: aiResult.verified,
  confidence: aiResult.confidence,
  reason: "AI Analysis",
};

const aiSummary =
  aiResult.summary;

const recommendedResources =
  (aiResult.recommendedResources || [])
    .map((resource: any) =>
      typeof resource === "string"
        ? resource
        : resource.type
    );
let nearestResources: any[] = [];

try {
  nearestResources =
    await findNearestResources(
      latitude,
      longitude
    );
    console.log(
    "NEAREST:",
    nearestResources
  );
} 
catch (error) {
  console.error(
    "Nearest Resource Error:",
    error
  );

  nearestResources = [];
}
    const incident = await Incident.create({
      incidentId: `AERIS-${Date.now()}`,
      latitude,
      longitude,
       locationName,
      disasterType,
      description,
      severity,
      aiSummary,
      recommendedResources,
      nearestResources,
      verification,
      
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
  console.log(error);

  res.status(500).json({
    success: false,
    message: "Failed to create SOS",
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