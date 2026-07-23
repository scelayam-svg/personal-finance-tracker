export type Role = "USER" | "ADMIN";
export type AccountType = "CASH" | "BANK" | "CREDIT_CARD";
export type Currency = "CRC" | "USD";
export type TransactionType = "INCOME" | "EXPENSE";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  currency: Currency;
  initialBalance: string;
  userId: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string | null;
  userId: string | null;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: string;
  amountInBaseCurrency: string;
  exchangeRateUsed: string;
  description: string | null;
  date: string;
  accountId: string;
  categoryId: string;
  account: Account;
  category: Category;
}

export interface Budget {
  id: string;
  amount: string;
  month: number;
  year: number;
  userId: string;
  categoryId: string;
  category: Category;
  spentAmount: number;
  remainingAmount: number;
  percentageUsed: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AuthResponse {
  user: User;
  token: string;
}