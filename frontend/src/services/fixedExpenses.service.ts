import { api } from "./api";

export type Frequency = "MONTHLY" | "BIWEEKLY";

export interface FixedExpense {
  id: string;
  name: string;
  amount: string;
  currency: "CRC" | "USD";
  frequency: Frequency;
  accountId: string;
  categoryId: string | null;
  category: { id: string; name: string; icon: string | null } | null;
}

export interface Income {
  id: string;
  name: string;
  amount: string;
  currency: "CRC" | "USD";
  frequency: Frequency;
  accountId: string;
}

export interface MonthlyPlanSummary {
  totalIncomeMonthly: number;
  totalExpensesMonthly: number;
  remainingMonthly: number;
  incomeBreakdown: {
    id: string;
    name: string;
    amount: number;
    currency: string;
    frequency: Frequency;
    monthlyAmount: number;
  }[];
  expenseBreakdown: {
    id: string;
    name: string;
    amount: number;
    currency: string;
    frequency: Frequency;
    categoryName: string | null;
    monthlyAmount: number;
  }[];
}

export interface GenerateResult {
  generatedCount: number;
  transactionIds: string[];
}

export async function getSummary(): Promise<MonthlyPlanSummary> {
  const response = await api.get<MonthlyPlanSummary>("/fixed-expenses/summary");
  return response.data;
}

export async function generatePendingTransactions(): Promise<GenerateResult> {
  const response = await api.post<GenerateResult>("/fixed-expenses/generate");
  return response.data;
}

export async function getFixedExpenses(): Promise<FixedExpense[]> {
  const response = await api.get<FixedExpense[]>("/fixed-expenses/expenses");
  return response.data;
}

export async function createFixedExpense(input: {
  name: string;
  amount: number;
  currency: "CRC" | "USD";
  frequency: Frequency;
  accountId: string;
  categoryId?: string;
}): Promise<FixedExpense> {
  const response = await api.post<FixedExpense>("/fixed-expenses/expenses", input);
  return response.data;
}

export async function deleteFixedExpense(id: string): Promise<void> {
  await api.delete(`/fixed-expenses/expenses/${id}`);
}

export async function getIncomes(): Promise<Income[]> {
  const response = await api.get<Income[]>("/fixed-expenses/incomes");
  return response.data;
}

export async function createIncome(input: {
  name: string;
  amount: number;
  currency: "CRC" | "USD";
  frequency: Frequency;
  accountId: string;
}): Promise<Income> {
  const response = await api.post<Income>("/fixed-expenses/incomes", input);
  return response.data;
}

export async function deleteIncome(id: string): Promise<void> {
  await api.delete(`/fixed-expenses/incomes/${id}`);
}