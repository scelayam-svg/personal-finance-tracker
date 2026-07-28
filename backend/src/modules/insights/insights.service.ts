import { prisma } from "../../lib/prisma";
import { getMonthlyPlanSummary } from "../fixed-expenses/fixedExpenses.service";

export interface Insight {
  type: "warning" | "info" | "positive";
  message: string;
}

async function getMonthTotal(userId: string, month: number, year: number) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);

  const result = await prisma.transaction.aggregate({
    where: {
      account: { userId },
      type: "EXPENSE",
      date: { gte: startDate, lte: endDate },
    },
    _sum: { amountInBaseCurrency: true },
  });

  return Number(result._sum.amountInBaseCurrency ?? 0);
}

async function getCategorySpendingComparison(userId: string, month: number, year: number) {
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;

  const [currentByCategory, prevByCategory] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        account: { userId },
        type: "EXPENSE",
        date: {
          gte: new Date(year, month - 1, 1),
          lte: new Date(year, month, 0, 23, 59, 59),
        },
      },
      _sum: { amountInBaseCurrency: true },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: {
        account: { userId },
        type: "EXPENSE",
        date: {
          gte: new Date(prevYear, prevMonth - 1, 1),
          lte: new Date(prevYear, prevMonth, 0, 23, 59, 59),
        },
      },
      _sum: { amountInBaseCurrency: true },
    }),
  ]);

  const prevMap = new Map(
    prevByCategory.map((c) => [c.categoryId, Number(c._sum.amountInBaseCurrency ?? 0)])
  );

  const comparisons: { categoryId: string; current: number; previous: number }[] = [];

  for (const current of currentByCategory) {
    const currentAmount = Number(current._sum.amountInBaseCurrency ?? 0);
    const previousAmount = prevMap.get(current.categoryId) ?? 0;
    comparisons.push({
      categoryId: current.categoryId,
      current: currentAmount,
      previous: previousAmount,
    });
  }

  return comparisons;
}

export async function generateInsights(userId: string): Promise<Insight[]> {
  const insights: Insight[] = [];
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const currentTotal = await getMonthTotal(userId, month, year);
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const prevTotal = await getMonthTotal(userId, prevMonth, prevYear);

  if (prevTotal > 0) {
    const changePercent = ((currentTotal - prevTotal) / prevTotal) * 100;
    if (changePercent > 20) {
      insights.push({
        type: "warning",
        message: `Gastaste ${changePercent.toFixed(0)}% más este mes que el anterior. Vale la pena revisar en qué se fue ese incremento.`,
      });
    } else if (changePercent < -20) {
      insights.push({
        type: "positive",
        message: `Redujiste tu gasto un ${Math.abs(changePercent).toFixed(0)}% respecto al mes anterior. Buen trabajo.`,
      });
    }
  }

  const categoryComparisons = await getCategorySpendingComparison(userId, month, year);
  const categories = await prisma.category.findMany({
    where: { id: { in: categoryComparisons.map((c) => c.categoryId) } },
  });
  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));

  for (const comp of categoryComparisons) {
    if (comp.previous > 0) {
      const changePercent = ((comp.current - comp.previous) / comp.previous) * 100;
      if (changePercent > 40 && comp.current > 10000) {
        insights.push({
          type: "warning",
          message: `Tu gasto en ${categoryNames.get(comp.categoryId) ?? "una categoría"} subió ${changePercent.toFixed(0)}% respecto al mes pasado.`,
        });
      }
    }
  }

  const budgets = await prisma.budget.findMany({
    where: { userId, month, year },
    include: { category: true },
  });

  for (const budget of budgets) {
    const spent = await prisma.transaction.aggregate({
      where: {
        categoryId: budget.categoryId,
        type: "EXPENSE",
        account: { userId },
        date: {
          gte: new Date(year, month - 1, 1),
          lte: new Date(year, month, 0, 23, 59, 59),
        },
      },
      _sum: { amountInBaseCurrency: true },
    });

    const spentAmount = Number(spent._sum.amountInBaseCurrency ?? 0);
    const budgetAmount = Number(budget.amount);
    const percentUsed = budgetAmount > 0 ? (spentAmount / budgetAmount) * 100 : 0;

    if (percentUsed >= 90 && percentUsed < 100) {
      insights.push({
        type: "warning",
        message: `Tu presupuesto de ${budget.category.name} está al ${percentUsed.toFixed(0)}%. Quedan pocos días del mes.`,
      });
    } else if (percentUsed >= 100) {
      insights.push({
        type: "warning",
        message: `Ya superaste tu presupuesto de ${budget.category.name} este mes.`,
      });
    }
  }

  try {
    const planSummary = await getMonthlyPlanSummary(userId);
    if (planSummary.totalIncomeMonthly > 0) {
      const commitmentPercent =
        (planSummary.totalExpensesMonthly / planSummary.totalIncomeMonthly) * 100;
      if (commitmentPercent > 70) {
        insights.push({
          type: "warning",
          message: `Tus gastos fijos representan el ${commitmentPercent.toFixed(0)}% de tu ingreso mensual. Lo recomendable es mantenerlo debajo del 50-60%.`,
        });
      }
    }
  } catch {
    // Sin datos de gastos fijos configurados todavía, se omite este insight
  }

  if (insights.length === 0) {
    insights.push({
      type: "info",
      message: "Todo se ve estable este mes. Seguí registrando tus movimientos para obtener más análisis.",
    });
  }

  return insights.slice(0, 4);
}