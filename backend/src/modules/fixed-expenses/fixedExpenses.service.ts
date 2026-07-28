import { prisma } from "../../lib/prisma";
import { convertToBaseCurrency } from "../../utils/currency";
import { CreateFixedExpenseInput, CreateIncomeInput } from "./fixedExpenses.schema";

function normalizeToMonthly(amount: number, frequency: "MONTHLY" | "BIWEEKLY"): number {
  return frequency === "BIWEEKLY" ? amount * 2 : amount;
}

async function validateAccountOwnership(userId: string, accountId: string) {
  const account = await prisma.account.findFirst({ where: { id: accountId, userId } });
  if (!account) {
    throw new Error("ACCOUNT_NOT_FOUND");
  }
  return account;
}

export async function createFixedExpense(userId: string, input: CreateFixedExpenseInput) {
  await validateAccountOwnership(userId, input.accountId);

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
    include: { category: true, account: true },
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
  await validateAccountOwnership(userId, input.accountId);

  return prisma.income.create({
    data: { ...input, userId },
  });
}

export async function listIncomes(userId: string) {
  return prisma.income.findMany({
    where: { userId },
    include: { account: true },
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

const FREQUENCY_DAYS: Record<"MONTHLY" | "BIWEEKLY", number> = {
  MONTHLY: 30,
  BIWEEKLY: 15,
};

async function ensureDefaultCategory(userId: string): Promise<string> {
  const existing = await prisma.category.findFirst({
    where: { name: "Otros", userId: null },
  });
  if (existing) return existing.id;

  const created = await prisma.category.create({
    data: { name: "Otros", userId: null },
  });
  return created.id;
}

export async function generatePendingTransactions(userId: string) {
  const now = new Date();
  const generated: string[] = [];

  const [fixedExpenses, incomes] = await Promise.all([
    prisma.fixedExpense.findMany({ where: { userId } }),
    prisma.income.findMany({ where: { userId } }),
  ]);

  const defaultCategoryId = await ensureDefaultCategory(userId);

  for (const expense of fixedExpenses) {
    const referenceDate = expense.lastGeneratedAt ?? expense.createdAt;
    const daysSince = Math.floor(
      (now.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24)
    );


    if (daysSince >= FREQUENCY_DAYS[expense.frequency]) {
      const { amountInBaseCurrency, exchangeRateUsed } = await convertToBaseCurrency(
        Number(expense.amount),
        expense.currency
      );

      const tx = await prisma.transaction.create({
        data: {
          type: "EXPENSE",
          amount: expense.amount,
          amountInBaseCurrency,
          exchangeRateUsed,
          description: `${expense.name} (gasto fijo automático)`,
          date: now,
          accountId: expense.accountId,
          categoryId: expense.categoryId ?? defaultCategoryId,
          generatedFromId: expense.id,
        },
      });

      await prisma.fixedExpense.update({
        where: { id: expense.id },
        data: { lastGeneratedAt: now },
      });

      generated.push(tx.id);
    }
  }

  for (const income of incomes) {
    const referenceDate = income.lastGeneratedAt ?? income.createdAt;
    const daysSince = Math.floor(
      (now.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysSince >= FREQUENCY_DAYS[income.frequency]) {
      const { amountInBaseCurrency, exchangeRateUsed } = await convertToBaseCurrency(
        Number(income.amount),
        income.currency
      );

      const tx = await prisma.transaction.create({
        data: {
          type: "INCOME",
          amount: income.amount,
          amountInBaseCurrency,
          exchangeRateUsed,
          description: `${income.name} (ingreso automático)`,
          date: now,
          accountId: income.accountId,
          categoryId: defaultCategoryId,
          generatedFromId: income.id,
        },
      });

      await prisma.income.update({
        where: { id: income.id },
        data: { lastGeneratedAt: now },
      });

      generated.push(tx.id);
    }
  }

  return { generatedCount: generated.length, transactionIds: generated };
}