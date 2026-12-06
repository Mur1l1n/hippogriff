import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import "./styles.css";
import { AuthDialog } from "./features/ipv4/components/AuthDialog";
import {
  deleteSubnetwork,
  getCurrentUser,
  getSubnetworks,
  logoutUser,
  saveSubnetwork,
  updateSubnetwork,
} from "./features/ipv4/ipv4Api";
import { AppRoutes } from "./routes/AppRoutes";

function App() {
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [subnetworks, setSubnetworks] = useState([]);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((authenticatedUser) => active && setUser(authenticatedUser))
      .catch((error) => {
        if (active && error.status !== 401) setSaveMessage(error.message);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setSubnetworks([]);
      return undefined;
    }

    let active = true;
    getSubnetworks()
      .then((items) => active && setSubnetworks(items))
      .catch((error) => active && setSaveMessage(error.message));

    return () => {
      active = false;
    };
  }, [user]);

  const handleSaveSubnetwork = async (configuration) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }

    setSaveMessage("");
    try {
      await saveSubnetwork(configuration);
      setSubnetworks(await getSubnetworks());
      setSaveMessage("Configuração salva na sua conta.");
    } catch (error) {
      setSaveMessage(error.message);
    }
  };

  const handleUpdateSubnetwork = async (id, configuration) => {
    setSaveMessage("");
    try {
      await updateSubnetwork(id, configuration);
      setSubnetworks(await getSubnetworks());
      setSaveMessage("Sub-rede atualizada.");
    } catch (error) {
      setSaveMessage(error.message);
      throw error;
    }
  };

  const handleDeleteSubnetwork = async (id) => {
    setSaveMessage("");
    try {
      await deleteSubnetwork(id);
      setSubnetworks(await getSubnetworks());
      setSaveMessage("Sub-rede removida.");
    } catch (error) {
      setSaveMessage(error.message);
    }
  };

  const handleLogout = async () => {
    setSaveMessage("");
    try {
      await logoutUser();
      setUser(null);
    } catch (error) {
      setSaveMessage(error.message);
    }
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
            onClick={user ? handleLogout : () => setAuthOpen(true)}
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
        onUpdate={handleUpdateSubnetwork}
        onDelete={handleDeleteSubnetwork}
      />

      <footer className="site-footer">
        <span>HIPPOGRIFF · Planejamento visual de redes IPv4</span>
        <Link to="/calculations">Abrir cálculos →</Link>
      </footer>

      <AuthDialog
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(authenticatedUser) => {
          setUser(authenticatedUser);
          setAuthOpen(false);
        }}
      />
    </div>
  );
}

export default App;
