import http from "./http";

export const getTimeline = async (incidentId: string) => {
  const { data } = await http.get(`/timeline/${incidentId}`);
  return data.data;
};
