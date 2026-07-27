import { useEffect, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { useAuth } from "../hooks/useAuth";
import * as transactionsService from "../services/transactions.service";
import type { MonthlySummary } from "../services/transactions.service";
import { SkeletonDashboard } from "../components/Skeleton";


const monthNames = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

const CHART_COLORS = ["#c9a66b", "#5fae85", "#c4685a", "#6b8fc4", "#a67bc4", "#c4a067"];

export default function DashboardPage() {
  const { user } = useAuth();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [summary, setSummary] = useState<MonthlySummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
    transactionsService
      .getMonthlySummary(month, year)
      .then(setSummary)
      .finally(() => setIsLoading(false));
  }, [month, year]);

  function formatMoney(amount: number) {
    return amount.toLocaleString("es-CR", { style: "currency", currency: "CRC" });
  }

  const sortedCategories = summary
    ? [...summary.expensesByCategory].sort((a, b) => b.total - a.total)
    : [];
  const maxCategoryTotal = sortedCategories.length > 0 ? sortedCategories[0].total : 0;

  return (
    <div>
      <div className="page-header">
        <h1>Hola, {user?.name?.split(" ")[0]}</h1>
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
  <SkeletonDashboard />
) : (
        <>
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
                        background: "#1b232c",
                        border: "1px solid #2c3641",
                        borderRadius: 8,
                        color: "#edeff2",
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
        </>
      )}
    </div>
  );
}