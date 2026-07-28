import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { LayoutDashboard, Wallet, ArrowLeftRight, PiggyBank, Receipt, LogOut } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/accounts", label: "Cuentas", icon: Wallet },
  { to: "/transactions", label: "Transacciones", icon: ArrowLeftRight },
  { to: "/budgets", label: "Presupuestos", icon: PiggyBank },
  { to: "/fixed-expenses", label: "Gastos Fijos", icon: Receipt },
];

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-brand">Finanzas</div>
        <div className="sidebar-brand-rule" />
        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  isActive ? "sidebar-link sidebar-link-active" : "sidebar-link"
                }
              >
                <Icon />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <span className="sidebar-user">{user?.name}</span>
          <button onClick={logout} className="sidebar-logout">
            <LogOut size={14} />
            <span className="sidebar-logout-text">Cerrar sesión</span>
          </button>
        </div>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}