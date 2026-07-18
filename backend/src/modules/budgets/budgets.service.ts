import { prisma } from "../../lib/prisma";
import { CreateBudgetInput, UpdateBudgetInput } from "./budgets.schema";

async function validateCategoryAccess(userId: string, categoryId: string) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, OR: [{ userId: null }, { userId }] },
  });

  if (!category) {
    throw new Error("CATEGORY_NOT_FOUND");
  }
}

export async function createBudget(userId: string, input: CreateBudgetInput) {
  await validateCategoryAccess(userId, input.categoryId);

  const existing = await prisma.budget.findUnique({
    where: {
      userId_categoryId_month_year: {
        userId,
        categoryId: input.categoryId,
        month: input.month,
        year: input.year,
      },
    },
  });

  if (existing) {
    throw new Error("BUDGET_ALREADY_EXISTS");
  }

  return prisma.budget.create({
    data: { ...input, userId },
  });
}

export async function listBudgets(userId: string, month?: number, year?: number) {
  const budgets = await prisma.budget.findMany({
    where: {
      userId,
      ...(month && { month }),
      ...(year && { year }),
    },
    include: { category: true },
    orderBy: [{ year: "desc" }, { month: "desc" }],
  });

  // Para cada presupuesto, calculamos cuánto se ha gastado en esa categoría/mes/año
  const budgetsWithSpending = await Promise.all(
    budgets.map(async (budget) => {
      const startDate = new Date(budget.year, budget.month - 1, 1);
      const endDate = new Date(budget.year, budget.month, 0, 23, 59, 59);

      const spent = await prisma.transaction.aggregate({
        where: {
          categoryId: budget.categoryId,
          type: "EXPENSE",
          account: { userId },
          date: { gte: startDate, lte: endDate },
        },
        _sum: { amountInBaseCurrency: true },
      });

      const spentAmount = Number(spent._sum.amountInBaseCurrency ?? 0);
      const budgetAmount = Number(budget.amount);

      return {
        ...budget,
        spentAmount,
        remainingAmount: budgetAmount - spentAmount,
        percentageUsed: budgetAmount > 0 ? (spentAmount / budgetAmount) * 100 : 0,
      };
    })
  );

  return budgetsWithSpending;
}

export async function getBudgetById(userId: string, budgetId: string) {
  const budget = await prisma.budget.findFirst({
    where: { id: budgetId, userId },
    include: { category: true },
  });

  if (!budget) {
    throw new Error("BUDGET_NOT_FOUND");
  }

  return budget;
}

export async function updateBudget(
  userId: string,
  budgetId: string,
  input: UpdateBudgetInput
) {
  await getBudgetById(userId, budgetId); // valida ownership

  return prisma.budget.update({
    where: { id: budgetId },
    data: input,
  });
}

export async function deleteBudget(userId: string, budgetId: string) {
  await getBudgetById(userId, budgetId); // valida ownership
  return prisma.budget.delete({ where: { id: budgetId } });
}