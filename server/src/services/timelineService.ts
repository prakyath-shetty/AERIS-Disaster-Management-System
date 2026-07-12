import Timeline from "../models/Timeline.js";

export const addTimelineEvent = async (
  incidentId: string,
  title: string,
  description: string,
  createdBy = "System"
) => {
  await Timeline.create({
    incidentId,
    title,
    description,
    createdBy,
  });
};