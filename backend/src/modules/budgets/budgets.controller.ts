import { Response } from "express";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { getIdParam } from "../../utils/params";
import { createBudgetSchema, updateBudgetSchema } from "./budgets.schema";
import {
  createBudget,
  listBudgets,
  getBudgetById,
  updateBudget,
  deleteBudget,
} from "./budgets.service";

function handleKnownErrors(err: unknown, res: Response) {
  const knownErrors: Record<string, { status: number; message: string }> = {
    CATEGORY_NOT_FOUND: { status: 404, message: "Categoría no encontrada" },
    BUDGET_NOT_FOUND: { status: 404, message: "Presupuesto no encontrado" },
    BUDGET_ALREADY_EXISTS: {
      status: 409,
      message: "Ya existe un presupuesto para esa categoría en ese mes",
    },
  };

  if (err instanceof Error && knownErrors[err.message]) {
    const { status, message } = knownErrors[err.message];
    return res.status(status).json({ error: message });
  }

  return null;
}

export async function create(req: AuthRequest, res: Response) {
  const parsed = createBudgetSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  try {
    const budget = await createBudget(req.user!.userId, parsed.data);
    return res.status(201).json(budget);
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}

export async function list(req: AuthRequest, res: Response) {
  const month = req.query.month ? Number(req.query.month) : undefined;
  const year = req.query.year ? Number(req.query.year) : undefined;

  const budgets = await listBudgets(req.user!.userId, month, year);
  return res.status(200).json(budgets);
}

export async function getOne(req: AuthRequest, res: Response) {
  try {
    const id = getIdParam(req.params.id);
    const budget = await getBudgetById(req.user!.userId, id);
    return res.status(200).json(budget);
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}

export async function update(req: AuthRequest, res: Response) {
  const parsed = updateBudgetSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  try {
    const id = getIdParam(req.params.id);
    const budget = await updateBudget(req.user!.userId, id, parsed.data);
    return res.status(200).json(budget);
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}

export async function remove(req: AuthRequest, res: Response) {
  try {
    const id = getIdParam(req.params.id);
    await deleteBudget(req.user!.userId, id);
    return res.status(204).send();
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}