import { api } from "./api";
import type { User } from "../types";

export interface AuthResult {
  user: User;
  accessToken: string;
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const response = await api.post<AuthResult>("/auth/login", { email, password });
  return response.data;
}

export async function register(
  name: string,
  email: string,
  password: string
): Promise<AuthResult> {
  const response = await api.post<AuthResult>("/auth/register", {
    name,
    email,
    password,
  });
  return response.data;
}

export async function refresh(): Promise<AuthResult> {
  const response = await api.post<AuthResult>("/auth/refresh");
  return response.data;
}

export async function logout(): Promise<void> {
  await api.post("/auth/logout");
}