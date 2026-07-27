import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Account, Category, Transaction, TransactionType } from "../types";
import * as transactionsService from "../services/transactions.service";
import * as accountsService from "../services/accounts.service";
import * as categoriesService from "../services/categories.service";
import { getCategoryIcon } from "../utils/categoryIcons";
import { SkeletonTable } from "../components/Skeleton";



export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterAccountId, setFilterAccountId] = useState("");
  const [filterCategoryId, setFilterCategoryId] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState<TransactionType>("EXPENSE");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadData() {
    setIsLoading(true);
    try {
      const [txResult, accountsResult, categoriesResult] = await Promise.all([
        transactionsService.getTransactions({
          page,
          limit: 10,
          accountId: filterAccountId || undefined,
          categoryId: filterCategoryId || undefined,
        }),
        accountsService.getAccounts(),
        categoriesService.getCategories(),
      ]);
      setTransactions(txResult.data);
      setTotalPages(txResult.pagination.totalPages);
      setAccounts(accountsResult);
      setCategories(categoriesResult);
    } catch {
      setError("No se pudieron cargar las transacciones");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filterAccountId, filterCategoryId]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      await transactionsService.createTransaction({
        type,
        amount: Number(amount),
        description: description || undefined,
        date,
        accountId,
        categoryId,
      });
      setAmount("");
      setDescription("");
      setShowForm(false);
      setPage(1);
      await loadData();
    } catch {
      setError("No se pudo crear la transacción. Verificá los datos.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar esta transacción?")) return;
    await transactionsService.deleteTransaction(id);
    await loadData();
  }

  function handleExport() {
    const url = transactionsService.getExportUrl({
      accountId: filterAccountId || undefined,
      categoryId: filterCategoryId || undefined,
    });
    window.open(url, "_blank");
  }

  function formatMoney(amount: string, currency: string) {
    return Number(amount).toLocaleString("es-CR", { style: "currency", currency });
  }

  return (
    <div>
      <div className="page-header">
        <h1>Transacciones</h1>
        <div className="page-header-actions">
          <button className="btn-secondary" onClick={handleExport}>
            Exportar CSV
          </button>
          <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancelar" : "Nueva transacción"}
          </button>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}

      {showForm && (
        <form onSubmit={handleSubmit} className="card form">
          <div className="form-row">
            <label htmlFor="type">Tipo</label>
            <select
              id="type"
              value={type}
              onChange={(e) => setType(e.target.value as TransactionType)}
            >
              <option value="EXPENSE">Gasto</option>
              <option value="INCOME">Ingreso</option>
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="amount">Monto</label>
            <input
              id="amount"
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div className="form-row">
            <label htmlFor="accountId">Cuenta</label>
            <select
              id="accountId"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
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
            <label htmlFor="date">Fecha</label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div className="form-row">
            <label htmlFor="description">Descripción (opcional)</label>
            <input
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej: Almuerzo con clientes"
            />
          </div>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? "Guardando..." : "Guardar transacción"}
          </button>
        </form>
      )}

      <div className="filters-bar">
        <select
          value={filterAccountId}
          onChange={(e) => {
            setFilterAccountId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Todas las cuentas</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <select
          value={filterCategoryId}
          onChange={(e) => {
            setFilterCategoryId(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
  <SkeletonTable rows={5} />
) : transactions.length === 0 ? (
        <div className="empty-state">
          <p>No hay transacciones que coincidan con estos filtros.</p>
        </div>
      ) : (
        <>
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Descripción</th>
                <th>Categoría</th>
                <th>Cuenta</th>
                <th>Monto</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id}>
                  <td>{new Date(tx.date).toLocaleDateString("es-CR")}</td>
                  <td>{tx.description || "—"}</td>
                  <td>
  <span className="category-cell">
    {(() => {
      const Icon = getCategoryIcon(tx.category.icon);
      return <Icon size={15} />;
    })()}
    {tx.category.name}
  </span>
</td>
                  <td>{tx.account.name}</td>
                  <td
                    className={tx.type === "INCOME" ? "amount-income" : "amount-expense"}
                  >
                    {tx.type === "INCOME" ? "+" : "-"}
                    {formatMoney(tx.amount, tx.account.currency)}
                  </td>
                  <td>
                    <button
                      className="icon-btn"
                      onClick={() => handleDelete(tx.id)}
                      aria-label="Eliminar transacción"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="pagination">
            <button
              className="btn-secondary"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Anterior
            </button>
            <span className="text-secondary">
              Página {page} de {totalPages}
            </span>
            <button
              className="btn-secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Siguiente
            </button>
          </div>
        </>
      )}
    </div>
  );
}