import http from "./http";

export interface IncidentFilters {
  status?: string;
  disasterType?: string;
  q?: string;
  from?: string;
  to?: string;
}

export interface Incident {
  id: string;
  _id: string;
  incidentId: string;
  latitude: number;
  longitude: number;
  locationName?: string;
  disasterType: string;
  severity: string;
  status: string;
  description?: string;
  aiSummary?: string;
  aiAnalysisAvailable?: boolean;
  aiAnalysisStatus?: "PENDING" | "COMPLETED" | "UNAVAILABLE" | string;
  aiAnalysis?: {
    disasterType: string;
    severity: string;
    descriptionAnalysis: string;
    summary: string;
    priorityRecommendation: {
      level: "IMMEDIATE" | "URGENT" | "STANDARD" | "LOW";
      rationale: string;
    };
    recommendedResources: string[];
    suggestedActions: string[];
    available: boolean;
    status: string;
    requiresHumanReview: boolean;
  } | null;
  recommendedResources?: string[];
  priorityScore?: number;
  reportCount?: number;
  assignedTo?: string;
  authorityNote?: string;
  nearestResources?: Array<Record<string, unknown>>;
  createdAt?: string;
  [key: string]: unknown;
}

export const createSOS = async (data: {
  latitude: number;
  longitude: number;
  disasterType: string;
  description: string;
  source: string;
  deviceId?: string;
}) => {
  const { data: response } = await http.post("/incident/sos", data);
  return response as { success: boolean; duplicate: boolean; data: Incident };
};

export const getIncidents = async (filters: IncidentFilters = {}) => {
  const { data } = await http.get("/incident", { params: filters });
  return data as { success: boolean; data: Incident[]; count: number; hotspots: unknown[] };
};

export const getMyIncidents = async () => {
  const { data } = await http.get("/incident/mine");
  return data as { success: boolean; data: Incident[] };
};

export const getAssignedIncidents = async () => {
  const { data } = await http.get("/incident/assigned");
  return data as { success: boolean; data: Incident[] };
};

export const updateIncidentStatus = async (
  id: string,
  status: string,
  authorityNote?: string,
) => {
  const { data } = await http.patch(`/incident/${id}/status`, {
    status,
    authorityNote,
  });
  return data;
};

export const assignIncident = async (id: string, authorityId: string) => {
  const { data } = await http.patch(`/incident/${id}/assign`, { authorityId });
  return data;
};

export const getIncidentHistory = async (id: string) => {
  const { data } = await http.get(`/incident/${id}/history`);
  return data.data as Array<{
    id: string;
    _id: string;
    action: string;
    details: string;
    actorName: string;
    createdAt: string;
  }>;
};
