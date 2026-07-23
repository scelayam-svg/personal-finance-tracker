import { api } from "./api";
import type { Category } from "../types";

export async function getCategories(): Promise<Category[]> {
  const response = await api.get<Category[]>("/categories");
  return response.data;
}

export async function createCategory(input: {
  name: string;
  icon?: string;
}): Promise<Category> {
  const response = await api.post<Category>("/categories", input);
  return response.data;
}