import axios from "axios";
import API_URL from "../config/api";

const http = axios.create({
  baseURL: API_URL,
  timeout: 15_000,
  headers: { "Content-Type": "application/json" },
});

http.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (axios.isAxiosError(error)) {
      const message =
        error.response?.data?.message ||
        (error.code === "ECONNABORTED"
          ? "The request timed out. Please try again."
          : "Unable to reach the AERIS service.");
      return Promise.reject(new Error(message));
    }
    return Promise.reject(error);
  },
);

export default http;
