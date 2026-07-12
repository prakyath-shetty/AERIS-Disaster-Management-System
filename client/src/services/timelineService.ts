import axios from "axios";

const API_URL = "http://localhost:5000/api";

export const getTimeline = async (
  incidentId: string,
  token: string
) => {
  const response = await axios.get(
    `${API_URL}/timeline/${incidentId}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data.data;
};