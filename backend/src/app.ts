import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import authRoutes from "./modules/auth/auth.routes";
import accountsRoutes from "./modules/accounts/accounts.routes";
import categoriesRoutes from "./modules/categories/categories.routes";
import transactionsRoutes from "./modules/transactions/transactions.routes";
import budgetsRoutes from "./modules/budgets/budgets.routes";
import fixedExpensesRoutes from "./modules/fixed-expenses/fixedExpenses.routes";
import { errorHandler } from "./middlewares/error.middleware";
import insightsRoutes from "./modules/insights/insights.routes";

const app = express();

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",")
  : ["http://localhost:5173"];

app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: "Demasiados intentos. Intentá de nuevo en unos minutos." },
  standardHeaders: true,
  legacyHeaders: false,
});

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/accounts", accountsRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/transactions", transactionsRoutes);
app.use("/api/budgets", budgetsRoutes);
app.use("/api/fixed-expenses", fixedExpensesRoutes);
app.use("/api/insights", insightsRoutes);

app.use(errorHandler);

export default app;