import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Wallet, Landmark, CreditCard } from "lucide-react";
import type { Account } from "../types";
import * as accountsService from "../services/accounts.service";
import { SkeletonCards } from "../components/Skeleton";

const accountTypeLabels: Record<Account["type"], string> = {
  CASH: "Efectivo",
  BANK: "Banco",
  CREDIT_CARD: "Tarjeta de crédito",
};

const accountTypeIcons: Record<Account["type"], typeof Wallet> = {
  CASH: Wallet,
  BANK: Landmark,
  CREDIT_CARD: CreditCard,
};

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState<Account["type"]>("CASH");
  const [currency, setCurrency] = useState<"CRC" | "USD">("CRC");
  const [initialBalance, setInitialBalance] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function loadAccounts() {
    try {
      const data = await accountsService.getAccounts();
      setAccounts(data);
    } catch {
      setError("No se pudieron cargar las cuentas");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setError("");

    try {
      await accountsService.createAccount({
        name,
        type,
        currency,
        initialBalance: Number(initialBalance) || 0,
      });
      setName("");
      setInitialBalance("");
      setShowForm(false);
      await loadAccounts();
    } catch {
      setError("No se pudo crear la cuenta");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar esta cuenta? Se borrarán también sus transacciones.")) {
      return;
    }
    await accountsService.deleteAccount(id);
    await loadAccounts();
  }

  if (isLoading) {
  return <SkeletonCards count={3} />;
}

  return (
    <div>
      <div className="page-header">
        <h1>Cuentas</h1>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Cancelar" : "Nueva cuenta"}
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      {showForm && (
        <form onSubmit={handleSubmit} className="card form">
          <div className="form-row">
            <label htmlFor="name">Nombre</label>
            <input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Cuenta de ahorros"
              required
            />
          </div>
          <div className="form-row">
            <label htmlFor="type">Tipo</label>
            <select
              id="type"
              value={type}
              onChange={(e) => setType(e.target.value as Account["type"])}
            >
              <option value="CASH">Efectivo</option>
              <option value="BANK">Banco</option>
              <option value="CREDIT_CARD">Tarjeta de crédito</option>
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="currency">Moneda</label>
            <select
              id="currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as "CRC" | "USD")}
            >
              <option value="CRC">Colones (CRC)</option>
              <option value="USD">Dólares (USD)</option>
            </select>
          </div>
          <div className="form-row">
            <label htmlFor="initialBalance">Saldo inicial</label>
            <input
              id="initialBalance"
              type="number"
              step="0.01"
              value={initialBalance}
              onChange={(e) => setInitialBalance(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <button type="submit" className="btn-primary" disabled={isSubmitting}>
            {isSubmitting ? "Guardando..." : "Guardar cuenta"}
          </button>
        </form>
      )}

      {accounts.length === 0 && !showForm ? (
        <div className="empty-state">
          <p>Todavía no tenés cuentas registradas.</p>
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            Crear tu primera cuenta
          </button>
        </div>
      ) : (
        <div className="accounts-grid">
          {accounts.map((account) => {
            const Icon = accountTypeIcons[account.type];
            return (
              <div key={account.id} className="card account-card">
                <div className="account-card-header">
                  <span className="account-type-badge">
                    <Icon size={13} />
                    {accountTypeLabels[account.type]}
                  </span>
                  <button
                    className="icon-btn"
                    onClick={() => handleDelete(account.id)}
                    aria-label="Eliminar cuenta"
                  >
                    ✕
                  </button>
                </div>
                <h3>{account.name}</h3>
                <p className="account-balance">
                  {Number(account.initialBalance).toLocaleString("es-CR", {
                    style: "currency",
                    currency: account.currency,
                  })}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}