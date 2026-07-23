import { api } from "./api";
import type { Account } from "../types";

export async function getAccounts(): Promise<Account[]> {
  const response = await api.get<Account[]>("/accounts");
  return response.data;
}

export async function createAccount(input: {
  name: string;
  type: "CASH" | "BANK" | "CREDIT_CARD";
  currency: "CRC" | "USD";
  initialBalance: number;
}): Promise<Account> {
  const response = await api.post<Account>("/accounts", input);
  return response.data;
}

export async function deleteAccount(id: string): Promise<void> {
  await api.delete(`/accounts/${id}`);
}