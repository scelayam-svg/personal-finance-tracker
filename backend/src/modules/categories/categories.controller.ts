import { Response } from "express";
import { AuthRequest } from "../../middlewares/auth.middleware";
import { createCategorySchema } from "./categories.schema";
import { getCategoriesForUser, createCategory } from "./categories.service";

export async function list(req: AuthRequest, res: Response) {
  const categories = await getCategoriesForUser(req.user!.userId);
  return res.status(200).json(categories);
}

export async function create(req: AuthRequest, res: Response) {
  const parsed = createCategorySchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten().fieldErrors });
  }

  try {
    const category = await createCategory(req.user!.userId, parsed.data);
    return res.status(201).json(category);
  } catch (err) {
    if (err instanceof Error && err.message === "CATEGORY_ALREADY_EXISTS") {
      return res.status(409).json({ error: "Ya tenés una categoría con ese nombre" });
    }
    throw err;
  }
}