import { api } from "./api";
import type { Budget } from "../types";

export async function getBudgets(month?: number, year?: number): Promise<Budget[]> {
  const response = await api.get<Budget[]>("/budgets", {
    params: { month, year },
  });
  return response.data;
}

export async function createBudget(input: {
  categoryId: string;
  amount: number;
  month: number;
  year: number;
}): Promise<Budget> {
  const response = await api.post<Budget>("/budgets", input);
  return response.data;
}

export async function deleteBudget(id: string): Promise<void> {
  await api.delete(`/budgets/${id}`);
}