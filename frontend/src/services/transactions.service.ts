import { api } from "./api";
import type { PaginatedResponse, Transaction, TransactionType } from "../types";

export interface TransactionFilters {
  accountId?: string;
  categoryId?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
}

export async function getTransactions(
  filters: TransactionFilters = {}
): Promise<PaginatedResponse<Transaction>> {
  const response = await api.get<PaginatedResponse<Transaction>>("/transactions", {
    params: filters,
  });
  return response.data;
}

export async function createTransaction(input: {
  type: TransactionType;
  amount: number;
  description?: string;
  date: string;
  accountId: string;
  categoryId: string;
}): Promise<Transaction> {
  const response = await api.post<Transaction>("/transactions", input);
  return response.data;
}

export async function deleteTransaction(id: string): Promise<void> {
  await api.delete(`/transactions/${id}`);
}

export function getExportUrl(filters: TransactionFilters = {}): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined) params.append(key, String(value));
  });
  const baseUrl = api.defaults.baseURL || "";
  return `${baseUrl}/transactions/export?${params.toString()}`;
}


export interface MonthlySummary {
  totalIncome: number;
  totalExpense: number;
  totalBalance: number;
  expensesByCategory: { name: string; total: number }[];
}

export async function getMonthlySummary(
  month: number,
  year: number
): Promise<MonthlySummary> {
  const response = await api.get<MonthlySummary>("/transactions/summary", {
    params: { month, year },
  });
  return response.data;
}