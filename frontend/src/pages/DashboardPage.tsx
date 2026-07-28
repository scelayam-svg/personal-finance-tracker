import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { AlertTriangle, TrendingUp, Info, Sparkles } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import * as transactionsService from "../services/transactions.service";
import * as accountsService from "../services/accounts.service";
import * as insightsService from "../services/insights.service";
import type { MonthlySummary } from "../services/transactions.service";
import type { Account, Transaction } from "../types";
import type { Insight } from "../services/insights.service";
import { getCategoryIcon } from "../utils/categoryIcons";

const monthNames = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const CHART_COLORS = ["#ff6b4a", "#8b7fe8", "#3dd68c", "#ff5c7a", "#4ecdc4", "#ffc857"];

const insightIcons = {
  warning: AlertTriangle,
  positive: TrendingUp,
  info: Info,
};

export default function DashboardPage() {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      transactionsService.getMonthlySummary(month, year),
      accountsService.getAccounts(),
      transactionsService.getTransactions({ page: 1, limit: 5 }),
      insightsService.getInsights().catch(() => []),
    ])
      .then(([summaryData, accountsData, transactionsData, insightsData]) => {
        setSummary(summaryData);
        setAccounts(accountsData);
        setRecentTransactions(transactionsData.data);
        setInsights(insightsData);
      })
      .finally(() => setIsLoading(false));
  }, [month, year]);

  function formatMoney(amount: number, currency: string = "CRC") {
    return amount.toLocaleString("es-CR", { style: "currency", currency });
  }

  function formatRelativeDate(dateStr: string) {
    const date = new Date(dateStr);
    const today = new Date();
    const diffDays = Math.floor(
      (today.setHours(0, 0, 0, 0) - date.setHours(0, 0, 0, 0)) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 0) return "Hoy";
    if (diffDays === 1) return "Ayer";
    if (diffDays > 1 && diffDays < 7) return `Hace ${diffDays} días`;
    return new Date(dateStr).toLocaleDateString("es-CR");
  }

  const sortedCategories = summary
    ? [...summary.expensesByCategory].sort((a, b) => b.total - a.total)
    : [];
  const maxCategoryTotal = sortedCategories.length > 0 ? sortedCategories[0].total : 0;

  const firstName = user?.name?.split(" ")[0] ?? "";
  const now2 = new Date();
  const hour = now2.getHours();
  const greeting = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{greeting}, {firstName}</h1>
          <p className="page-subtitle">
            Tu dinero en {accounts.length} {accounts.length === 1 ? "cuenta" : "cuentas"} · resumen de {monthNames[month - 1]} {year}
          </p>
        </div>
        <div className="filters-bar">
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {monthNames.map((name, index) => (
              <option key={index} value={index + 1}>
                {name}
              </option>
            ))}
          </select>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[year - 1, year, year + 1].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isLoading || !summary ? (
        <p className="text-secondary">Cargando resumen...</p>
      ) : (
        <>
          {insights.length > 0 && (
            <div className="card insights-card">
              <div className="insights-header">
                <div className="insights-header-icon">
                  <Sparkles size={16} />
                </div>
                <h2>Consejos del mes</h2>
              </div>
              <div className="insights-list">
                {insights.map((insight, index) => {
                  const Icon = insightIcons[insight.type];
                  return (
                    <div key={index} className={`insight-row insight-${insight.type}`}>
                      <Icon size={16} />
                      <span>{insight.message}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="stats-grid">
            <div className="card stat-card">
              <span className="text-secondary">Balance total</span>
              <span className="stat-value">{formatMoney(summary.totalBalance)}</span>
            </div>
            <div className="card stat-card">
              <span className="text-secondary">Ingresos del mes</span>
              <span className="stat-value amount-income">
                {formatMoney(summary.totalIncome)}
              </span>
            </div>
            <div className="card stat-card">
              <span className="text-secondary">Gastos del mes</span>
              <span className="stat-value amount-expense">
                {formatMoney(summary.totalExpense)}
              </span>
            </div>
          </div>

          {accounts.length > 0 && (
            <div className="accounts-strip">
              {accounts.map((account) => (
                <div key={account.id} className="account-strip-card">
                  <span className="account-strip-name">{account.name}</span>
                  <span className="account-strip-balance">
                    {formatMoney(Number(account.initialBalance), account.currency)}
                  </span>
                  <span className="account-strip-currency">{account.currency}</span>
                </div>
              ))}
            </div>
          )}

          <div className="dashboard-charts">
            <div className="card chart-card">
              <h2>Gasto por categoría</h2>
              {summary.expensesByCategory.length === 0 ? (
                <p className="text-secondary">
                  No hay gastos registrados en {monthNames[month - 1]} {year}.
                </p>
              ) : (
                <ResponsiveContainer width="100%" height={280}>
                  <PieChart>
                    <Pie
                      data={summary.expensesByCategory}
                      dataKey="total"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={95}
                      label={(entry) => entry.name}
                    >
                      {summary.expensesByCategory.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatMoney(Number(value))}
                      contentStyle={{
                        background: "#131417",
                        border: "1px solid #26282d",
                        borderRadius: 8,
                        color: "#f2f3f5",
                      }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="card chart-card">
              <h2>Ranking de categorías</h2>
              {sortedCategories.length === 0 ? (
                <p className="text-secondary">Sin datos para este período.</p>
              ) : (
                <div className="ranking-bars">
                  {sortedCategories.map((cat, index) => (
                    <div key={cat.name} className="ranking-row">
                      <div className="ranking-row-header">
                        <span className="ranking-row-name">{cat.name}</span>
                        <span className="ranking-row-amount">
                          {formatMoney(cat.total)}
                        </span>
                      </div>
                      <div className="ranking-bar-track">
                        <div
                          className="ranking-bar-fill"
                          style={{
                            width: `${(cat.total / maxCategoryTotal) * 100}%`,
                            background: CHART_COLORS[index % CHART_COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card recent-transactions-card">
            <div className="section-header">
              <h2>Últimas transacciones</h2>
            </div>
            {recentTransactions.length === 0 ? (
              <p className="text-secondary">Todavía no hay transacciones registradas.</p>
            ) : (
              <div className="recent-list">
                {recentTransactions.map((tx) => {
                  const Icon = getCategoryIcon(tx.category.icon);
                  return (
                    <div key={tx.id} className="recent-row">
                      <div className="recent-row-icon">
                        <Icon size={16} />
                      </div>
                      <div className="recent-row-info">
                        <span className="recent-row-name">
                          {tx.description || tx.category.name}
                        </span>
                        <span className="recent-row-meta">
                          {tx.category.name} · {tx.account.name} ·{" "}
                          {formatRelativeDate(tx.date)}
                        </span>
                      </div>
                      <span
                        className={
                          tx.type === "INCOME" ? "amount-income" : "amount-expense"
                        }
                      >
                        {tx.type === "INCOME" ? "+" : "-"}
                        {formatMoney(Number(tx.amount), tx.account.currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}