import { z } from "zod";

export const createFixedExpenseSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  amount: z.number().positive("El monto debe ser mayor a 0"),
  currency: z.enum(["CRC", "USD"]),
  frequency: z.enum(["MONTHLY", "BIWEEKLY"]),
  categoryId: z.string().uuid().optional(),
});

export const createIncomeSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  amount: z.number().positive("El monto debe ser mayor a 0"),
  currency: z.enum(["CRC", "USD"]),
  frequency: z.enum(["MONTHLY", "BIWEEKLY"]),
});

export type CreateFixedExpenseInput = z.infer<typeof createFixedExpenseSchema>;
export type CreateIncomeInput = z.infer<typeof createIncomeSchema>;