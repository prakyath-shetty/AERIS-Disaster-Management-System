import http from "./http";

export interface AuthUser {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: "CITIZEN" | "AUTHORITY" | "ADMIN" | string;
  department?: string;
  availability?: boolean;
}

export interface RegisterUser {
  name: string;
  phone: string;
  email: string;
  password: string;
}

export const loginAuthority = async (email: string, password: string) => {
  const { data } = await http.post("/auth/login", { email, password });
  return data as { success: boolean; token: string; user: AuthUser };
};

export const registerCitizen = async (input: RegisterUser) => {
  const { data } = await http.post("/auth/citizen/register", input);
  return data;
};

export const getCurrentUser = async () => {
  const { data } = await http.get("/auth/me");
  return data.user as AuthUser;
};

export const updateUserLanguage = async (language: "en" | "kn" | "hi") => {
  const { data } = await http.patch("/auth/me/language", { language });
  return data.user as AuthUser;
};

export const getAuthorities = async () => {
  const { data } = await http.get("/auth/authorities");
  return data as { success: boolean; data: AuthUser[] };
};

export const getUsers = async () => {
  const { data } = await http.get("/auth/users");
  return data as { success: boolean; data: AuthUser[] };
};

export const setAuthorityAvailability = async (id: string, available: boolean) => {
  const { data } = await http.patch(`/auth/users/${id}/availability`, { available });
  return data;
};

export const deleteAuthority = async (id: string) => {
  const { data } = await http.delete(`/auth/authorities/${id}`);
  return data;
};

export const createAuthority = async (
  input: RegisterUser & { department: string },
) => {
  const { data } = await http.post("/auth/register", input);
  return data;
};
