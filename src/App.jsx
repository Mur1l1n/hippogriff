import { useEffect, useState } from "react";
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
import { HomePage } from "./features/home/HomePage";
import { SubnetworkDetails } from "./features/workspace/SubnetworkDetails";
import { NetworkWorkspace } from "./features/workspace/NetworkWorkspace";

const getCurrentPage = () => {
  if (window.location.hash === "#workspace") return "workspace";
  if (window.location.hash === "#details") return "details";
  return "home";
};

function App() {
  const [page, setPage] = useState(getCurrentPage);
  const [user, setUser] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [subnetworks, setSubnetworks] = useState([]);
  const [saveMessage, setSaveMessage] = useState("");

  useEffect(() => {
    const syncPage = () => setPage(getCurrentPage());
    window.addEventListener("hashchange", syncPage);
    return () => window.removeEventListener("hashchange", syncPage);
  }, []);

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
        <a className="site-brand" href="#home" aria-label="HIPPOGRIFF início">
          <span className="site-brand-mark">
            <img src={`${import.meta.env.BASE_URL}static/logo.png`} alt="" />
          </span>
          <span>
            HIPPOGRIFF<span className="brand-period">.</span>
          </span>
        </a>
        <nav className="site-nav" aria-label="Navegação principal">
          <a
            className={
              page === "home" ? "site-nav-link active" : "site-nav-link"
            }
            href="#home"
          >
            Início
          </a>
          <a
            className={
              page === "workspace" ? "site-nav-link active" : "site-nav-link"
            }
            href="#workspace"
          >
            Workspace
          </a>
          <a
            className={
              page === "details" ? "site-nav-link active" : "site-nav-link"
            }
            href="#details"
          >
            Sub-redes
          </a>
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

      {page === "workspace" ? (
        <NetworkWorkspace
          user={user}
          saveMessage={saveMessage}
          onRequestLogin={() => setAuthOpen(true)}
          onSave={handleSaveSubnetwork}
        />
      ) : page === "details" ? (
        <SubnetworkDetails
          user={user}
          subnetworks={subnetworks}
          saveMessage={saveMessage}
          onRequestLogin={() => setAuthOpen(true)}
          onUpdate={handleUpdateSubnetwork}
          onDelete={handleDeleteSubnetwork}
        />
      ) : (
        <HomePage />
      )}

      <footer className="site-footer">
        <span>HIPPOGRIFF · Planejamento visual de redes IPv4</span>
        <a href="#workspace">Abrir workspace →</a>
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
