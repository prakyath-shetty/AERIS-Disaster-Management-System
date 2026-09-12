import EmergencyResource from "../models/EmergencyResource.js";

export async function getAvailableResources(department: string) {
  return await EmergencyResource.find({
    department,
    status: "available",
  });
}

export async function dispatchResource(
  resourceId: string,
  incidentId: string
) {
  return await EmergencyResource.findByIdAndUpdate(
    resourceId,
    {
      status: "dispatched",
      assignedIncident: incidentId,
    },
    {
      new: true,
    }
  );
}

export async function releaseResource(resourceId: string) {
  return await EmergencyResource.findByIdAndUpdate(
    resourceId,
    {
      status: "available",
      assignedIncident: null,
    },
    {
      new: true,
    }
  );
}