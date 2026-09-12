import type { Request, Response } from "express";
import Incident from "../models/Incident.js";
import User from "../models/User.js";
import type{ AuthRequest } from "../middleware/authMiddleware.js";
import axios from "axios";
import { canReportIncident }
from "../services/rateLimiter.js";
import { getCommunityConfidence }
from "../services/communityVerification.js";
import { findNearestResources }
from "../services/nearestResource.js";
import { calculatePriorityScore }
from "../services/priorityService.js";
import { findDuplicateIncident }
from "../services/duplicateDetector.js";
import { checkEscalation } from "../services/escalationService.js"; 
import {
  detectHotspots
} from "../services/hotspotService.js";
import { analyzeIncident }
from "../services/ollamaService.js";
import Resource from "../models/Resource.js";
import { findNearbyResources }
from "../services/openStreetMapService.js";
import { io } from "../server.js";
import { getDispatchRecommendation }
from "../services/dispatchService.js";
import { addTimelineEvent }
from "../services/timelineService.js";
import { assignAuthority } from "../services/assignmentService.js";
const calculateDistance = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) => {
  const R = 6371;

  const dLat =
    ((lat2 - lat1) * Math.PI) / 180;

  const dLon =
    ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) *
      Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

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
      deviceId,
    } = req.body;
    console.log("DEVICE RECEIVED:", deviceId);
    const clientIp =
  req.ip ||
  req.socket.remoteAddress ||
  "unknown";

{/*if (
  !canReportIncident(clientIp)
) {
  return res.status(429).json({
    success: false,
    message:
      "Too many SOS reports. Please wait 5 minutes.",
  });
}*/}
    const duplicate =
  await findDuplicateIncident(
    latitude,
    longitude,
    disasterType
  );
if (duplicate) {

  duplicate.reportCount =
    (duplicate.reportCount || 1) + 1;
  duplicate.communityConfidence =
    getCommunityConfidence(duplicate.reportCount);
duplicate.priorityScore =
  calculatePriorityScore(
    duplicate.verification.confidence,
    duplicate.communityConfidence
  );
  await duplicate.save();

  return res.status(200).json({
    success: true,
    duplicate: true,
    message: "Existing incident updated",
    data: duplicate,
  });
}
let locationName = "";

let osmResources: any[] = [];

try {
  osmResources =
    await findNearbyResources(
      latitude,
      longitude
    );

  console.log(
    "OSM RESOURCES:",
    osmResources.length
  );
} catch (error) {
  console.log(
    "OSM unavailable, using local resources"
  );
}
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

let aiResult;

try {
  aiResult = JSON.parse(jsonOnly);
} catch (err) {
  console.error("AI JSON Parse Error:", err);

  aiResult = {
    severity: "medium",
    verified: false,
    confidence: 50,
    summary: description,
    recommendedResources: [],
  };
}

let severity =
  aiResult.severity?.toLowerCase() ||
  "medium";

const severityMap: any = {
  low: "low",
  medium: "medium",
  high: "high",
  critical: "critical",
  emergency: "critical",
};

severity =
  severityMap[severity] ||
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

let nearestHospital = null;
let nearestFireStation = null;
let nearestPoliceStation = null;

try {
const resourceData =
  await findNearestResources(
    latitude,
    longitude
  );
console.log(
  "NEAREST RESOURCE DATA:",
  resourceData
);
nearestHospital =
  resourceData.nearestHospital;

nearestFireStation =
  resourceData.nearestFireStation;

nearestPoliceStation =
  resourceData.nearestPoliceStation;

nearestResources =
  resourceData.allResources;if (disasterType === "medical") {
  nearestResources =
    nearestResources.filter(
      (r: any) =>
        r.type.includes("hospital")
    );
}

if (disasterType === "fire") {
  nearestResources =
    nearestResources.filter(
      (r: any) =>
        r.type.includes("fire") ||
        r.type.includes("hospital")
    );
}

if (disasterType === "flood") {
  nearestResources =
    nearestResources.filter(
      (r: any) =>
        r.type.includes("shelter") ||
        r.type.includes("police")
    );
}

if (disasterType === "earthquake") {
  nearestResources =
    nearestResources.filter(
      (r: any) =>
        r.type.includes("hospital") ||
        r.type.includes("fire") ||
        r.type.includes("shelter")
    );
}console.log(
  "SMART RESOURCES:",
  nearestResources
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
}const communityConfidence =
  getCommunityConfidence(1);
  const priorityScore =
  calculatePriorityScore(
    verification.confidence,
    communityConfidence
  );
  const dispatch =
  getDispatchRecommendation(
    disasterType,
    severity
  );
  console.log(
  "DEVICE BEFORE SAVE:",
  deviceId
);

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

  nearestHospital,
  nearestFireStation,
  nearestPoliceStation,
  nearestShelter: null,
dispatchAuthorities:
  dispatch.authorities,

dispatchPriority:
  dispatch.priority,
  verification,
  deviceId,
  communityConfidence,
  priorityScore,

  source: source || "app",
});
const escalation = await checkEscalation({
  status:incident.status,
  createdAt:incident.createdAt,
  disasterType:incident.disasterType,
  severity:incident.severity,
  currentEscalateTarget:
  null,
});
const authority = await assignAuthority(incident.disasterType);

if(authority){
  incident.assignedTo = authority._id; 
  await incident.save();
}
await addTimelineEvent(
  incident._id.toString(),
  "SOS Created",
  "Emergency SOS received from citizen."
);
await addTimelineEvent(
  incident._id.toString(),
  "AI Analysis Completed",
  `Severity: ${severity}, Confidence: ${verification.confidence}%`
);
await addTimelineEvent(
  incident._id.toString(),
  "Dispatch Recommendation Generated",
  dispatch.authorities.join(", ")
);
   io.emit("newIncident", incident);

console.log(
  "🚨 New Incident Broadcasted"
);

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
      priorityScore: -1
    });

const hotspots =
  detectHotspots(incidents);

res.status(200).json({
  success: true,
  count: incidents.length,
  hotspots,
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
await addTimelineEvent(
  incident!._id.toString(),
  "Status Updated",
  `Status changed to ${status}`,
  currentUser?.name || "Authority"
);
if (authorityNote) {
  await addTimelineEvent(
    incident!._id.toString(),
    "Authority Note Added",
    authorityNote,
    currentUser?.name || "Authority"
  );
}
    if (!incident) {
      return res.status(404).json({
        success: false,
        message: "Incident not found",
      });
    }
    const communityConfidence =
  getCommunityConfidence(1);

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