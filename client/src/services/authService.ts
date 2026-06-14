import axios from "axios";
import API_URL from "../config/api";
export const loginAuthority = async (
  email: string,
  password: string
) => {
const response = await axios.post(
  `${API_URL}/auth/login`,
  {
    email,
    password,
  }
);

  return response.data;
};

export const getAuthorities =
  async () => {
    const token =
      localStorage.getItem("token");

    const response =
      await axios.get(
        `${API_URL}/auth/authorities`,
        {
          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

    return response.data;
  };

export const deleteAuthority =
  async (id: string) => {
    const token =
      localStorage.getItem("token");

    const response =
      await axios.delete(
        `${API_URL}/auth/authorities/${id}`,
        {
          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

    return response.data;
  };
  export const createAuthority =
  async (data: any) => {
    const token =
      localStorage.getItem("token");

    const response =
      await axios.post(
        `${API_URL}/auth/register`,
        data,
        {
          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

    return response.data;
  };