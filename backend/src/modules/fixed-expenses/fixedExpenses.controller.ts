import { Response } from "express";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { getIdParam } from "../../utils/params";
import { createFixedExpenseSchema, createIncomeSchema } from "./fixedExpenses.schema";
import {
  createFixedExpense,
  listFixedExpenses,
  deleteFixedExpense,
  createIncome,
  listIncomes,
  deleteIncome,
  getMonthlyPlanSummary,
  generatePendingTransactions,
} from "./fixedExpenses.service";

function handleKnownErrors(err: unknown, res: Response) {
  const knownErrors: Record<string, { status: number; message: string }> = {
    ACCOUNT_NOT_FOUND: { status: 404, message: "Cuenta no encontrada" },
    CATEGORY_NOT_FOUND: { status: 404, message: "Categoría no encontrada" },
    FIXED_EXPENSE_NOT_FOUND: { status: 404, message: "Gasto fijo no encontrado" },
    INCOME_NOT_FOUND: { status: 404, message: "Ingreso no encontrado" },
  };

  if (err instanceof Error && knownErrors[err.message]) {
    const { status, message } = knownErrors[err.message];
    return res.status(status).json({ error: message });
  }

  return null;
}

export async function createExpense(req: AuthRequest, res: Response) {
  const parsed = createFixedExpenseSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  try {
    const expense = await createFixedExpense(req.user!.userId, parsed.data);
    return res.status(201).json(expense);
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}

export async function listExpenses(req: AuthRequest, res: Response) {
  const expenses = await listFixedExpenses(req.user!.userId);
  return res.status(200).json(expenses);
}

export async function removeExpense(req: AuthRequest, res: Response) {
  try {
    const id = getIdParam(req.params.id);
    await deleteFixedExpense(req.user!.userId, id);
    return res.status(204).send();
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}

export async function createIncomeEntry(req: AuthRequest, res: Response) {
  const parsed = createIncomeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  try {
    const income = await createIncome(req.user!.userId, parsed.data);
    return res.status(201).json(income);
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}

export async function listIncomeEntries(req: AuthRequest, res: Response) {
  const incomes = await listIncomes(req.user!.userId);
  return res.status(200).json(incomes);
}

export async function removeIncome(req: AuthRequest, res: Response) {
  try {
    const id = getIdParam(req.params.id);
    await deleteIncome(req.user!.userId, id);
    return res.status(204).send();
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}

export async function summary(req: AuthRequest, res: Response) {
  const result = await getMonthlyPlanSummary(req.user!.userId);
  return res.status(200).json(result);
}

export async function generateTransactions(req: AuthRequest, res: Response) {
  const result = await generatePendingTransactions(req.user!.userId);
  return res.status(200).json(result);
}