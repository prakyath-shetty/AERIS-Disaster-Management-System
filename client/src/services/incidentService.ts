import axios from "axios";

const API_URL = "http://localhost:5000/api/incident";

export const createSOS = async (data: any) => {
  const response = await axios.post(
    `${API_URL}/sos`,
    data
  );

  return response.data;
};
export const getIncidents = async () => {
  const response = await axios.get(API_URL);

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
    `${API_URL}/${id}/status`,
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