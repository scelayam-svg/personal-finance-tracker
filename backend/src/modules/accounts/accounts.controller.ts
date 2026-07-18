import { Response } from "express";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { createAccountSchema, updateAccountSchema } from "./accounts.schema";
import { getIdParam } from "../../utils/params";
import {
  createAccount,
  getAccountsByUser,
  getAccountById,
  updateAccount,
  deleteAccount,
} from "./accounts.service";

export async function create(req: AuthRequest, res: Response) {
  const parsed = createAccountSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  const account = await createAccount(req.user!.userId, parsed.data);
  return res.status(201).json(account);
}

export async function list(req: AuthRequest, res: Response) {
  const accounts = await getAccountsByUser(req.user!.userId);
  return res.status(200).json(accounts);
}

export async function getOne(req: AuthRequest, res: Response) {
  try {
    const id = getIdParam(req.params.id);
    const account = await getAccountById(req.user!.userId, id);
    return res.status(200).json(account);
  } catch (err) {
    if (err instanceof Error && err.message === "ACCOUNT_NOT_FOUND") {
      return res.status(404).json({ error: "Cuenta no encontrada" });
    }
    throw err;
  }
}

export async function update(req: AuthRequest, res: Response) {
  const parsed = updateAccountSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  try {
    const id = getIdParam(req.params.id);
    const account = await updateAccount(req.user!.userId, id, parsed.data);
    return res.status(200).json(account);
  } catch (err) {
    if (err instanceof Error && err.message === "ACCOUNT_NOT_FOUND") {
      return res.status(404).json({ error: "Cuenta no encontrada" });
    }
    throw err;
  }
}

export async function remove(req: AuthRequest, res: Response) {
  try {
    const id = getIdParam(req.params.id);
    await deleteAccount(req.user!.userId, id);
    return res.status(204).send();
  } catch (err) {
    if (err instanceof Error && err.message === "ACCOUNT_NOT_FOUND") {
      return res.status(404).json({ error: "Cuenta no encontrada" });
    }
    throw err;
  }
}