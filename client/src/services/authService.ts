import axios from "axios";

const API_URL =
  "http://localhost:5000/api/auth";

export const loginAuthority = async (
  email: string,
  password: string
) => {
  const response = await axios.post(
    `${API_URL}/login`,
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
        `${API_URL}/authorities`,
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
        `${API_URL}/authorities/${id}`,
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
        `${API_URL}/register`,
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