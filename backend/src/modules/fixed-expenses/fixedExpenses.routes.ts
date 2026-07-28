import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware";
import {
  createExpense,
  listExpenses,
  removeExpense,
  createIncomeEntry,
  listIncomeEntries,
  removeIncome,
  summary,
  generateTransactions,
} from "./fixedExpenses.controller";

const router = Router();

router.use(requireAuth);

router.get("/summary", summary);
router.post("/generate", generateTransactions);

router.post("/expenses", createExpense);
router.get("/expenses", listExpenses);
router.delete("/expenses/:id", removeExpense);

router.post("/incomes", createIncomeEntry);
router.get("/incomes", listIncomeEntries);
router.delete("/incomes/:id", removeIncome);

export default router;