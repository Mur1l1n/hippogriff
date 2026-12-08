import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import "./styles.css";
import { AuthDialog } from "./features/ipv4/components/AuthDialog";
import { useAccount } from "./features/account/hooks/useAccount";
import { AppRoutes } from "./routes/AppRoutes";

function App() {
  const [authOpen, setAuthOpen] = useState(false);
  const account = useAccount();
  const { user, subnetworks, saveMessage } = account;

  const handleSaveSubnetwork = (configuration) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    return account.save(configuration);
  };

  return (
    <div className="app-shell app-shell-page">
      <header className="site-header">
        <Link className="site-brand" to="/" aria-label="HIPPOGRIFF início">
          <span className="site-brand-mark">
            <img src={`${import.meta.env.BASE_URL}static/logo.png`} alt="" />
          </span>
          <span>
            HIPPOGRIFF<span className="brand-period">.</span>
          </span>
        </Link>
        <nav className="site-nav" aria-label="Navegação principal">
          <NavLink
            className={({ isActive }) =>
              isActive ? "site-nav-link active" : "site-nav-link"
            }
            to="/"
            end
          >
            Início
          </NavLink>
          <NavLink
            className={({ isActive }) =>
              isActive ? "site-nav-link active" : "site-nav-link"
            }
            to="/calculations"
          >
            Cálculos
          </NavLink>
          <NavLink
            className={({ isActive }) =>
              isActive ? "site-nav-link active" : "site-nav-link"
            }
            to="/workspace"
          >
            Workspace
          </NavLink>
          <NavLink
            className={({ isActive }) =>
              isActive ? "site-nav-link active" : "site-nav-link"
            }
            to="/subnetworks"
          >
            Sub-redes
          </NavLink>
        </nav>
        <div className="site-account">
          {user ? (
            <span className="site-user">{user.name}</span>
          ) : (
            <span className="site-user">Planejamento livre</span>
          )}
          <button
            className="account-button"
            type="button"
            onClick={user ? account.logout : () => setAuthOpen(true)}
          >
            {user ? "Sair" : "Entrar"}
          </button>
        </div>
      </header>

      <AppRoutes
        user={user}
        subnetworks={subnetworks}
        saveMessage={saveMessage}
        onRequestLogin={() => setAuthOpen(true)}
        onSave={handleSaveSubnetwork}
        onUpdate={account.update}
        onDelete={account.remove}
      />

      <footer className="site-footer">
        <span>HIPPOGRIFF · Planejamento visual de redes IPv4</span>
        <Link to="/calculations">Abrir cálculos →</Link>
      </footer>

      <AuthDialog
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticate={account.authenticate}
        onAuthenticated={() => setAuthOpen(false)}
      />
    </div>
  );
}

export default App;
