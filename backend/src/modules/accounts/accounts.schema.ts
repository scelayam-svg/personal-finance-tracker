import { z } from "zod";

export const createAccountSchema = z.object({
  name: z.string().min(1, "El nombre es requerido"),
  type: z.enum(["CASH", "BANK", "CREDIT_CARD"]),
  currency: z.enum(["CRC", "USD"]),
  initialBalance: z.number().default(0),
});

export const updateAccountSchema = createAccountSchema.partial();

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;