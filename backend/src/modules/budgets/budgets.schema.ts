import { z } from "zod";

export const createBudgetSchema = z.object({
  categoryId: z.string().uuid("ID de categoría inválido"),
  amount: z.number().positive("El monto debe ser mayor a 0"),
  month: z.number().int().min(1).max(12),
  year: z.number().int().min(2020).max(2100),
});

export const updateBudgetSchema = z.object({
  amount: z.number().positive("El monto debe ser mayor a 0"),
});

export type CreateBudgetInput = z.infer<typeof createBudgetSchema>;
export type UpdateBudgetInput = z.infer<typeof updateBudgetSchema>;