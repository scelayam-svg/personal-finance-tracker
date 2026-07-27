import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Budget, Category } from "../types";
import * as budgetsService from "../services/budgets.service";
import * as categoriesService from "../services/categories.service";
import { getCategoryIcon } from "../utils/categoryIcons";
import { SkeletonCards } from "../components/Skeleton";



const monthNames = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

export default function BudgetsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [amount, setAmount] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadData() {
    setIsLoading(true);
    try {
      const [budgetsResult, categoriesResult] = await Promise.all([
        budgetsService.getBudgets(month, year),
        categoriesService.getCategories(),
      ]);
      setBudgets(budgetsResult);
      setCategories(categoriesResult);
    } catch {
      setError("No se pudieron cargar los presupuestos");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      await budgetsService.createBudget({
        categoryId,
        amount: Number(amount),
        month,
        year,
      });
      setAmount("");
      setCategoryId("");
      setShowForm(false);
      await loadData();
    } catch {
      setError("No se pudo crear el presupuesto. ¿Ya existe uno para esa categoría este mes?");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar este presupuesto?")) return;
    await budgetsService.deleteBudget(id);
    await loadData();
  }

  function formatMoney(amount: number) {
    return amount.toLocaleString("es-CR", { style: "currency", currency: "CRC" });
  }

  function getProgressColor(percentage: number) {
    if (percentage >= 100) return "var(--color-expense)";
    if (percentage >= 80) return "#facc15";
    return "var(--color-income)";
  }

  return (
    <div>
      <div className="page-header">
        <h1>Presupuestos</h1>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Cancelar" : "Nuevo presupuesto"}
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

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

      {showForm && (
        <form onSubmit={handleSubmit} className="card form">
          <div className="form-row">
            <label htmlFor="categoryId">Categoría</label>
            <select
              id="categoryId"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              <option value="">Seleccioná una categoría</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="amount">Monto límite (CRC)</label>
            <input
              id="amount"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? "Guardando..." : "Guardar presupuesto"}
          </button>
        </form>
      )}

      {isLoading ? (
  <SkeletonCards count={3} />
) : budgets.length === 0 ? (
        <div className="empty-state">
          <p>
            No hay presupuestos para {monthNames[month - 1]} {year}.
          </p>
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            Crear tu primer presupuesto
          </button>
        </div>
      ) : (
        <div className="budgets-list">
          {budgets.map((budget) => {
            const percentage = Math.min(budget.percentageUsed, 100);
            return (
              <div key={budget.id} className="card budget-card">
                <div className="budget-card-header">
                  <h3 className="budget-card-title">
  {(() => {
    const Icon = getCategoryIcon(budget.category.icon);
    return <Icon size={16} />;
  })()}
  {budget.category.name}
</h3>
                  <button
                    className="icon-btn"
                    onClick={() => handleDelete(budget.id)}
                    aria-label="Eliminar presupuesto"
                  >
                    ✕
                  </button>
                </div>
                <div className="budget-amounts">
                  <span>{formatMoney(budget.spentAmount)}</span>
                  <span className="text-secondary"> de {formatMoney(Number(budget.amount))}</span>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-bar-fill"
                    style={{
                      width: `${percentage}%`,
                      background: getProgressColor(budget.percentageUsed),
                    }}
                  />
                </div>
                <div className="budget-footer">
                  <span className="text-secondary">
                    {budget.percentageUsed.toFixed(0)}% usado
                  </span>
                  <span
                    className={
                      budget.remainingAmount < 0 ? "amount-expense" : "text-secondary"
                    }
                  >
                    {budget.remainingAmount < 0 ? "Excedido: " : "Disponible: "}
                    {formatMoney(Math.abs(budget.remainingAmount))}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}