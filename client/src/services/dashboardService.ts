import http from "./http";

export const getDashboardStats = async () => {
  const { data } = await http.get("/dashboard/stats");
  return data.data;
};

export const getNotifications = async () => {
  const { data } = await http.get("/notifications");
  return data.data as Array<{
    id: string;
    _id: string;
    title: string;
    message: string;
    read: boolean;
    createdAt: string;
    incidentId?: string;
  }>;
};

export const markNotificationRead = async (id: string) => {
  const { data } = await http.patch(`/notifications/${id}/read`);
  return data;
};
