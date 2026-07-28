import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Plus, TrendingUp, TrendingDown, Trash2 } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";
import * as service from "../services/fixedExpenses.service";
import * as accountsService from "../services/accounts.service";
import type {
  MonthlyPlanSummary,
  FixedExpense,
  Income,
  Frequency,
} from "../services/fixedExpenses.service";
import type { Account } from "../types";

const frequencyLabels: Record<Frequency, string> = {
  MONTHLY: "Mensual",
  BIWEEKLY: "Quincenal",
};

export default function FixedExpensesPage() {
  const [summary, setSummary] = useState<MonthlyPlanSummary | null>(null);
  const [expenses, setExpenses] = useState<FixedExpense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [generatedNotice, setGeneratedNotice] = useState("");

  const [showExpenseForm, setShowExpenseForm] = useState(false);
  const [expenseName, setExpenseName] = useState("");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseCurrency, setExpenseCurrency] = useState<"CRC" | "USD">("CRC");
  const [expenseFrequency, setExpenseFrequency] = useState<Frequency>("MONTHLY");
  const [expenseAccountId, setExpenseAccountId] = useState("");

  const [showIncomeForm, setShowIncomeForm] = useState(false);
  const [incomeName, setIncomeName] = useState("");
  const [incomeAmount, setIncomeAmount] = useState("");
  const [incomeCurrency, setIncomeCurrency] = useState<"CRC" | "USD">("CRC");
  const [incomeFrequency, setIncomeFrequency] = useState<Frequency>("MONTHLY");
  const [incomeAccountId, setIncomeAccountId] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadAll() {
    setIsLoading(true);
    try {
      await service.generatePendingTransactions().then((result) => {
        if (result.generatedCount > 0) {
          setGeneratedNotice(
            `Se generaron ${result.generatedCount} transacción(es) automática(s) desde tus gastos fijos e ingresos.`
          );
        }
      });

      const [summaryData, expensesData, incomesData, accountsData] = await Promise.all([
        service.getSummary(),
        service.getFixedExpenses(),
        service.getIncomes(),
        accountsService.getAccounts(),
      ]);
      setSummary(summaryData);
      setExpenses(expensesData);
      setIncomes(incomesData);
      setAccounts(accountsData);
    } catch {
      setError("No se pudo cargar la información");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function handleCreateExpense(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await service.createFixedExpense({
        name: expenseName,
        amount: Number(expenseAmount),
        currency: expenseCurrency,
        frequency: expenseFrequency,
        accountId: expenseAccountId,
      });
      setExpenseName("");
      setExpenseAmount("");
      setExpenseAccountId("");
      setShowExpenseForm(false);
      await loadAll();
    } catch {
      setError("No se pudo crear el gasto fijo");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCreateIncome(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await service.createIncome({
        name: incomeName,
        amount: Number(incomeAmount),
        currency: incomeCurrency,
        frequency: incomeFrequency,
        accountId: incomeAccountId,
      });
      setIncomeName("");
      setIncomeAmount("");
      setIncomeAccountId("");
      setShowIncomeForm(false);
      await loadAll();
    } catch {
      setError("No se pudo crear el ingreso");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteExpense(id: string) {
    if (!confirm("¿Eliminar este gasto fijo?")) return;
    await service.deleteFixedExpense(id);
    await loadAll();
  }

  async function handleDeleteIncome(id: string) {
    if (!confirm("¿Eliminar este ingreso?")) return;
    await service.deleteIncome(id);
    await loadAll();
  }

  function formatMoney(amount: number) {
    return amount.toLocaleString("es-CR", { style: "currency", currency: "CRC" });
  }

  if (isLoading || !summary) {
    return <p className="text-secondary">Cargando plan mensual...</p>;
  }

  const isPositive = summary.remainingMonthly >= 0;

  return (
    <div>
      <div className="page-header">
        <h1>Gastos Fijos</h1>
      </div>

      {error && <p className="error-text">{error}</p>}
      {generatedNotice && (
        <p className="success-text">{generatedNotice}</p>
      )}

      <div className={`hero-card ${isPositive ? "hero-card-positive" : "hero-card-negative"}`}>
        <div className="hero-card-icon">
          {isPositive ? <TrendingUp size={22} /> : <TrendingDown size={22} />}
        </div>
        <span className="hero-card-label">Disponible al mes</span>
        <span className="hero-card-value">{formatMoney(summary.remainingMonthly)}</span>
        <div className="hero-card-breakdown">
          <span>
            <strong className="amount-income">{formatMoney(summary.totalIncomeMonthly)}</strong>{" "}
            ingresos
          </span>
          <span className="hero-card-divider">−</span>
          <span>
            <strong className="amount-expense">{formatMoney(summary.totalExpensesMonthly)}</strong>{" "}
            gastos fijos
          </span>
        </div>
      </div>

      <div className="card chart-card" style={{ marginBottom: 16 }}>
        <h2>Distribución del ingreso mensual</h2>
        <div className="donut-modern-wrapper">
          <div className="donut-modern-chart">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={[
                    { name: "Gastos fijos", value: Math.max(summary.totalExpensesMonthly, 0) },
                    { name: "Disponible", value: Math.max(summary.remainingMonthly, 0) },
                  ]}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={72}
                  outerRadius={95}
                  paddingAngle={4}
                  cornerRadius={12}
                  startAngle={90}
                  endAngle={-270}
                >
                  <Cell fill="#ff6b4a" />
                  <Cell fill="#3dd68c" />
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
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-modern-center">
              <span className="donut-modern-center-label">Disponible</span>
              <span className="donut-modern-center-value">
                {formatMoney(summary.remainingMonthly)}
              </span>
            </div>
          </div>
          <div className="donut-modern-legend">
            <div className="donut-legend-item">
              <span className="allocation-dot" style={{ background: "#ff6b4a" }} />
              <span className="donut-legend-label">Gastos fijos</span>
              <span className="donut-legend-value">
                {formatMoney(summary.totalExpensesMonthly)}
              </span>
            </div>
            <div className="donut-legend-item">
              <span className="allocation-dot" style={{ background: "#3dd68c" }} />
              <span className="donut-legend-label">Disponible</span>
              <span className="donut-legend-value">
                {formatMoney(summary.remainingMonthly)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="two-column-grid">
        <div className="card">
          <div className="section-header">
            <h2>Ingresos</h2>
            <button
              className="btn-secondary btn-sm"
              onClick={() => setShowIncomeForm(!showIncomeForm)}
            >
              <Plus size={14} />
              Agregar
            </button>
          </div>

          {showIncomeForm && (
            <form onSubmit={handleCreateIncome} className="form">
              <div className="form-row">
                <label htmlFor="incomeName">Nombre</label>
                <input
                  id="incomeName"
                  value={incomeName}
                  onChange={(e) => setIncomeName(e.target.value)}
                  placeholder="Ej: Salario"
                  required
                />
              </div>
              <div className="form-row">
                <label htmlFor="incomeAmount">Monto</label>
                <input
                  id="incomeAmount"
                  type="number"
                  step="0.01"
                  value={incomeAmount}
                  onChange={(e) => setIncomeAmount(e.target.value)}
                  required
                />
              </div>
              <div className="form-row">
                <label htmlFor="incomeCurrency">Moneda</label>
                <select
                  id="incomeCurrency"
                  value={incomeCurrency}
                  onChange={(e) => setIncomeCurrency(e.target.value as "CRC" | "USD")}
                >
                  <option value="CRC">Colones (CRC)</option>
                  <option value="USD">Dólares (USD)</option>
                </select>
              </div>
              <div className="form-row">
                <label htmlFor="incomeFrequency">Frecuencia</label>
                <select
                  id="incomeFrequency"
                  value={incomeFrequency}
                  onChange={(e) => setIncomeFrequency(e.target.value as Frequency)}
                >
                  <option value="MONTHLY">Mensual</option>
                  <option value="BIWEEKLY">Quincenal</option>
                </select>
              </div>
              <div className="form-row">
                <label htmlFor="incomeAccountId">Cuenta destino</label>
                <select
                  id="incomeAccountId"
                  value={incomeAccountId}
                  onChange={(e) => setIncomeAccountId(e.target.value)}
                  required
                >
                  <option value="">Seleccioná una cuenta</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn-primary" disabled={isSubmitting}>
                Guardar
              </button>
            </form>
          )}

          {incomes.length === 0 ? (
            <p className="text-secondary">Todavía no registraste ingresos fijos.</p>
          ) : (
            <div className="entry-list">
              {incomes.map((income) => (
                <div key={income.id} className="entry-row">
                  <div>
                    <span className="entry-name">{income.name}</span>
                    <span className="entry-frequency">
                      {frequencyLabels[income.frequency]}
                    </span>
                  </div>
                  <div className="entry-actions">
                    <span className="entry-amount amount-income">
                      {Number(income.amount).toLocaleString("es-CR", {
                        style: "currency",
                        currency: income.currency,
                      })}
                    </span>
                    <button
                      className="icon-btn"
                      onClick={() => handleDeleteIncome(income.id)}
                      aria-label="Eliminar ingreso"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div className="section-header">
            <h2>Gastos fijos</h2>
            <button
              className="btn-secondary btn-sm"
              onClick={() => setShowExpenseForm(!showExpenseForm)}
            >
              <Plus size={14} />
              Agregar
            </button>
          </div>

          {showExpenseForm && (
            <form onSubmit={handleCreateExpense} className="form">
              <div className="form-row">
                <label htmlFor="expenseName">Nombre</label>
                <input
                  id="expenseName"
                  value={expenseName}
                  onChange={(e) => setExpenseName(e.target.value)}
                  placeholder="Ej: Carro"
                  required
                />
              </div>
              <div className="form-row">
                <label htmlFor="expenseAmount">Monto</label>
                <input
                  id="expenseAmount"
                  type="number"
                  step="0.01"
                  value={expenseAmount}
                  onChange={(e) => setExpenseAmount(e.target.value)}
                  required
                />
              </div>
              <div className="form-row">
                <label htmlFor="expenseCurrency">Moneda</label>
                <select
                  id="expenseCurrency"
                  value={expenseCurrency}
                  onChange={(e) => setExpenseCurrency(e.target.value as "CRC" | "USD")}
                >
                  <option value="CRC">Colones (CRC)</option>
                  <option value="USD">Dólares (USD)</option>
                </select>
              </div>
              <div className="form-row">
                <label htmlFor="expenseFrequency">Frecuencia</label>
                <select
                  id="expenseFrequency"
                  value={expenseFrequency}
                  onChange={(e) => setExpenseFrequency(e.target.value as Frequency)}
                >
                  <option value="MONTHLY">Mensual</option>
                  <option value="BIWEEKLY">Quincenal</option>
                </select>
              </div>
              <div className="form-row">
                <label htmlFor="expenseAccountId">Cuenta destino</label>
                <select
                  id="expenseAccountId"
                  value={expenseAccountId}
                  onChange={(e) => setExpenseAccountId(e.target.value)}
                  required
                >
                  <option value="">Seleccioná una cuenta</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency})
                    </option>
                  ))}
                </select>
              </div>
              <button type="submit" className="btn-primary" disabled={isSubmitting}>
                Guardar
              </button>
            </form>
          )}

          {expenses.length === 0 ? (
            <p className="text-secondary">Todavía no registraste gastos fijos.</p>
          ) : (
            <div className="entry-list">
              {expenses.map((expense) => (
                <div key={expense.id} className="entry-row">
                  <div>
                    <span className="entry-name">{expense.name}</span>
                    <span className="entry-frequency">
                      {frequencyLabels[expense.frequency]}
                    </span>
                  </div>
                  <div className="entry-actions">
                    <span className="entry-amount amount-expense">
                      {Number(expense.amount).toLocaleString("es-CR", {
                        style: "currency",
                        currency: expense.currency,
                      })}
                    </span>
                    <button
                      className="icon-btn"
                      onClick={() => handleDeleteExpense(expense.id)}
                      aria-label="Eliminar gasto fijo"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}