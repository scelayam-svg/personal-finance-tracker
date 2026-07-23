import { Response } from "express";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { getIdParam } from "../../utils/params";
import {
  createTransactionSchema,
  updateTransactionSchema,
  listTransactionsQuerySchema,
} from "./transactions.schema";
import {
  createTransaction,
  listTransactions,
  getTransactionById,
  updateTransaction,
  deleteTransaction,
  exportTransactionsToCsv,
  getMonthlySummary,
} from "./transactions.service";
import { Parser } from "json2csv";

function handleKnownErrors(err: unknown, res: Response) {
  const knownErrors: Record<string, { status: number; message: string }> = {
    ACCOUNT_NOT_FOUND: { status: 404, message: "Cuenta no encontrada" },
    CATEGORY_NOT_FOUND: { status: 404, message: "Categoría no encontrada" },
    TRANSACTION_NOT_FOUND: { status: 404, message: "Transacción no encontrada" },
  };

  if (err instanceof Error && knownErrors[err.message]) {
    const { status, message } = knownErrors[err.message];
    return res.status(status).json({ error: message });
  }

  return null;
}

export async function create(req: AuthRequest, res: Response) {
  const parsed = createTransactionSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  try {
    const transaction = await createTransaction(req.user!.userId, parsed.data);
    return res.status(201).json(transaction);
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}

export async function list(req: AuthRequest, res: Response) {
  const parsed = listTransactionsQuerySchema.safeParse(req.query);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  const result = await listTransactions(req.user!.userId, parsed.data);
  return res.status(200).json(result);
}

export async function getOne(req: AuthRequest, res: Response) {
  try {
    const id = getIdParam(req.params.id);
    const transaction = await getTransactionById(req.user!.userId, id);
    return res.status(200).json(transaction);
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}

export async function update(req: AuthRequest, res: Response) {
  const parsed = updateTransactionSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  try {
    const id = getIdParam(req.params.id);
    const transaction = await updateTransaction(req.user!.userId, id, parsed.data);
    return res.status(200).json(transaction);
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}

export async function remove(req: AuthRequest, res: Response) {
  try {
    const id = getIdParam(req.params.id);
    await deleteTransaction(req.user!.userId, id);
    return res.status(204).send();
  } catch (err) {
    const handled = handleKnownErrors(err, res);
    if (handled) return handled;
    throw err;
  }
}

export async function exportCsv(req: AuthRequest, res: Response) {
  const { accountId, categoryId, startDate, endDate } = req.query;

  const transactions = await exportTransactionsToCsv(req.user!.userId, {
    accountId: accountId as string | undefined,
    categoryId: categoryId as string | undefined,
    startDate: startDate as string | undefined,
    endDate: endDate as string | undefined,
  });

  const rows = transactions.map((t) => ({
    fecha: t.date.toISOString().split("T")[0],
    tipo: t.type === "INCOME" ? "Ingreso" : "Gasto",
    monto: t.amount.toString(),
    moneda: t.account.currency,
    montoEnColones: t.amountInBaseCurrency.toString(),
    categoria: t.category.name,
    cuenta: t.account.name,
    descripcion: t.description ?? "",
  }));

  const fields = [
    "fecha",
    "tipo",
    "monto",
    "moneda",
    "montoEnColones",
    "categoria",
    "cuenta",
    "descripcion",
  ];
  const parser = new Parser({ fields });
  const csv = parser.parse(rows);

  res.header("Content-Type", "text/csv");
  res.attachment(`transacciones_${new Date().toISOString().split("T")[0]}.csv`);
  return res.send(csv);
}

export async function summary(req: AuthRequest, res: Response) {
  const month = req.query.month ? Number(req.query.month) : new Date().getMonth() + 1;
  const year = req.query.year ? Number(req.query.year) : new Date().getFullYear();

  const result = await getMonthlySummary(req.user!.userId, month, year);
  return res.status(200).json(result);
}