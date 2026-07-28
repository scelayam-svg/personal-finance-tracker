import { prisma } from "../../lib/prisma";
import { convertToBaseCurrency } from "../../utils/currency";
import { CreateFixedExpenseInput, CreateIncomeInput } from "./fixedExpenses.schema";

function normalizeToMonthly(amount: number, frequency: "MONTHLY" | "BIWEEKLY"): number {
  return frequency === "BIWEEKLY" ? amount * 2 : amount;
}

export async function createFixedExpense(userId: string, input: CreateFixedExpenseInput) {
  if (input.categoryId) {
    const category = await prisma.category.findFirst({
      where: { id: input.categoryId, OR: [{ userId: null }, { userId }] },
    });
    if (!category) {
      throw new Error("CATEGORY_NOT_FOUND");
    }
  }

  return prisma.fixedExpense.create({
    data: { ...input, userId },
  });
}

export async function listFixedExpenses(userId: string) {
  return prisma.fixedExpense.findMany({
    where: { userId },
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function deleteFixedExpense(userId: string, id: string) {
  const expense = await prisma.fixedExpense.findFirst({ where: { id, userId } });
  if (!expense) {
    throw new Error("FIXED_EXPENSE_NOT_FOUND");
  }
  return prisma.fixedExpense.delete({ where: { id } });
}

export async function createIncome(userId: string, input: CreateIncomeInput) {
  return prisma.income.create({
    data: { ...input, userId },
  });
}

export async function listIncomes(userId: string) {
  return prisma.income.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function deleteIncome(userId: string, id: string) {
  const income = await prisma.income.findFirst({ where: { id, userId } });
  if (!income) {
    throw new Error("INCOME_NOT_FOUND");
  }
  return prisma.income.delete({ where: { id } });
}

export async function getMonthlyPlanSummary(userId: string) {
  const [fixedExpenses, incomes] = await Promise.all([
    prisma.fixedExpense.findMany({ where: { userId }, include: { category: true } }),
    prisma.income.findMany({ where: { userId } }),
  ]);

  let totalIncomeMonthly = 0;
  const incomeBreakdown = [];
  for (const income of incomes) {
    const { amountInBaseCurrency } = await convertToBaseCurrency(
      Number(income.amount),
      income.currency
    );
    const monthly = normalizeToMonthly(amountInBaseCurrency, income.frequency);
    totalIncomeMonthly += monthly;
    incomeBreakdown.push({
      id: income.id,
      name: income.name,
      amount: Number(income.amount),
      currency: income.currency,
      frequency: income.frequency,
      monthlyAmount: monthly,
    });
  }

  let totalExpensesMonthly = 0;
  const expenseBreakdown = [];
  for (const expense of fixedExpenses) {
    const { amountInBaseCurrency } = await convertToBaseCurrency(
      Number(expense.amount),
      expense.currency
    );
    const monthly = normalizeToMonthly(amountInBaseCurrency, expense.frequency);
    totalExpensesMonthly += monthly;
    expenseBreakdown.push({
      id: expense.id,
      name: expense.name,
      amount: Number(expense.amount),
      currency: expense.currency,
      frequency: expense.frequency,
      categoryName: expense.category?.name ?? null,
      monthlyAmount: monthly,
    });
  }

  return {
    totalIncomeMonthly,
    totalExpensesMonthly,
    remainingMonthly: totalIncomeMonthly - totalExpensesMonthly,
    incomeBreakdown,
    expenseBreakdown,
  };
}