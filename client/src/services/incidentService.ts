import axios from "axios";

import API_URL from "../config/api";

export const createSOS = async (data: any) => {
const response = await axios.post(
  `${API_URL}/incident/sos`,
  data
);

  return response.data;
};
export const getIncidents = async () => {
  const response = await axios.get(
    `${API_URL}/incident`
  );

  return response.data;
};

export const updateIncidentStatus = async (
  id: string,
  status: string,
  authorityNote?: string
)=> {
  const token =
    localStorage.getItem("token");

const response = await axios.patch(
  `${API_URL}/incident/${id}/status`,
    {
      status,
      authorityNote,
    },
    {
      headers: {
        Authorization:
          `Bearer ${token}`,
      },
    }
  );

  return response.data;
};