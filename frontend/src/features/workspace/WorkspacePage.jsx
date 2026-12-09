import { useEffect, useState } from "react";
import {
  getLabRouters,
  runLabRouterCommand,
} from "./services/workspaceService.js";

const READ_COMMANDS = [
  { id: "identity", label: "/system identity print" },
  { id: "interfaces", label: "/interface print" },
  { id: "addresses", label: "/ip address print" },
  { id: "routes", label: "/ip route print" },
];

const createTerminal = (number) => ({
  id: `terminal-${number}`,
  title: `Terminal ${number}`,
  commandId: "interfaces",
  entries: [],
});

const timeNow = () =>
  new Date().toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

export function WorkspacePage({ user, onRequestLogin }) {
  const [devices, setDevices] = useState([]);
  const [devicesLoading, setDevicesLoading] = useState(false);
  const [credentials, setCredentials] = useState({ username: "admin", password: "" });
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [message, setMessage] = useState("");
  const [terminals, setTerminals] = useState([createTerminal(1)]);
  const [activeTerminalId, setActiveTerminalId] = useState("terminal-1");
  const [history, setHistory] = useState([]);
  const [nextTerminalNumber, setNextTerminalNumber] = useState(2);

  const activeTerminal = terminals.find(({ id }) => id === activeTerminalId);
  const selectedDevice = devices.find(({ id }) => id === "r1");

  useEffect(() => {
    if (!user) {
      setDevices([]);
      setConnected(false);
      setCredentials({ username: "admin", password: "" });
      setHistory([]);
      setTerminals([createTerminal(1)]);
      setActiveTerminalId("terminal-1");
      setNextTerminalNumber(2);
      setMessage("");
      return;
    }

    let active = true;
    setDevicesLoading(true);
    getLabRouters()
      .then((result) => {
        if (active) setDevices(result);
      })
      .catch((error) => {
        if (active) setMessage(error.message);
      })
      .finally(() => {
        if (active) setDevicesLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user?.id]);

  const updateTerminal = (id, updater) => {
    setTerminals((current) =>
      current.map((terminal) =>
        terminal.id === id ? updater(terminal) : terminal,
      ),
    );
  };

  const appendResult = (commandId, result) => {
    const entry = {
      id: `${Date.now()}-${Math.random()}`,
      commandId,
      command: result.command,
      output: result.output || "(sem saída)",
      time: timeNow(),
    };

    if (activeTerminalId) {
      updateTerminal(activeTerminalId, (terminal) => ({
        ...terminal,
        entries: [...terminal.entries, entry].slice(-50),
      }));
    }
    setHistory((current) => [entry, ...current].slice(0, 100));
  };

  const connectToRouter = async (event) => {
    event.preventDefault();
    setConnecting(true);
    setMessage("");
    try {
      const result = await runLabRouterCommand(credentials, "identity");
      setConnected(true);
      appendResult("identity", result);
      setMessage(
        "Acesso SSH validado. Cada consulta abrirá uma conexão autenticada.",
      );
    } catch (error) {
      setConnected(false);
      setMessage(error.message);
    } finally {
      setConnecting(false);
    }
  };

  const disconnectFromRouter = () => {
    setConnected(false);
    setCredentials((current) => ({ ...current, password: "" }));
    setMessage("Acesso esquecido. A senha foi removida da memória da página.");
  };

  const executeCommand = async (event) => {
    event.preventDefault();
    if (!connected || !activeTerminal || executing) return;

    const { commandId } = activeTerminal;
    setExecuting(true);
    setMessage("");
    try {
      const result = await runLabRouterCommand(credentials, commandId);
      appendResult(commandId, result);
    } catch (error) {
      setConnected(false);
      setMessage(error.message);
    } finally {
      setExecuting(false);
    }
  };

  const openTerminal = () => {
    const terminal = createTerminal(nextTerminalNumber);
    setTerminals((current) => [...current, terminal]);
    setActiveTerminalId(terminal.id);
    setNextTerminalNumber((number) => number + 1);
  };

  const closeTerminal = (id) => {
    const remaining = terminals.filter((terminal) => terminal.id !== id);
    setTerminals(remaining);
    if (activeTerminalId === id) {
      setActiveTerminalId(remaining.at(-1)?.id || "");
    }
  };

  const applyHistoryCommand = (commandId) => {
    if (!activeTerminal) return;
    updateTerminal(activeTerminalId, (terminal) => ({
      ...terminal,
      commandId,
    }));
  };

  return (
    <main className="workspace-page">
      <section className="workspace-heading">
        <div>
          <p className="kicker">
            <span className="kicker-line"></span> Ferramentas de rede
          </p>
          <h1>
            Workspace<span className="yellow-dot">.</span>
          </h1>
          <p className="lead">
            Conecte-se ao roteador de laboratório, consulte informações e
            reutilize comandos entre janelas.
          </p>
        </div>
        <span className="workspace-status">
          {connected ? "ACESSO SSH VALIDADO" : "LABORATÓRIO"}
        </span>
      </section>

      <div className="workspace-safety-note" role="note">
        O acesso é limitado ao roteador de laboratório configurado no Docker e
        a comandos RouterOS somente de leitura. A senha fica apenas na memória
        desta página e é enviada ao backend para cada consulta; nunca é
        armazenada.
      </div>

      {!user ? (
        <section className="workspace-login-panel">
          <h2>Entre para acessar o laboratório</h2>
          <p>As conexões SSH do Workspace exigem uma sessão autenticada.</p>
          <button
            className="button button-primary"
            type="button"
            onClick={onRequestLogin}
          >
            Entrar
          </button>
        </section>
      ) : (
        <>
          <section
            className="workspace-console-grid"
            aria-label="Painéis do workspace"
          >
            <section
              className="workspace-pane"
              aria-labelledby="device-pane-title"
            >
              <header className="workspace-pane-heading">
                <div>
                  <p className="panel-kicker">01 · SSH DISPONÍVEL</p>
                  <h2 id="device-pane-title">Dispositivos</h2>
                </div>
                <span className="workspace-pane-count">{devices.length}</span>
              </header>

              {devicesLoading ? (
                <p className="workspace-empty">Verificando o roteador de laboratório…</p>
              ) : devices.length === 0 ? (
                <p className="workspace-empty">
                  Nenhum dispositivo SSH está configurado no Docker.
                </p>
              ) : (
                devices.map((device) => (
                  <article className="wifi-device" key={device.id}>
                    <div className="wifi-device-row">
                      <span className="wifi-device-icon" aria-hidden="true">
                        ◉
                      </span>
                      <span className="device-profile-copy">
                        <strong>{device.name}</strong>
                        <small>{device.address}</small>
                      </span>
                      <span
                        className={
                          device.available
                            ? "device-availability available"
                            : "device-availability"
                        }
                      >
                        {device.available ? "Disponível" : "Offline"}
                      </span>
                    </div>
                    {connected ? (
                      <button
                        className="button button-outline wifi-connect-button"
                        type="button"
                        onClick={disconnectFromRouter}
                      >
                        Esquecer acesso
                      </button>
                    ) : (
                      <form
                        className="device-profile-form"
                        onSubmit={connectToRouter}
                      >
                        <label>
                          Usuário
                          <input
                            autoComplete="off"
                            value={credentials.username}
                            onChange={(event) =>
                              setCredentials((current) => ({
                                ...current,
                                username: event.target.value,
                              }))
                            }
                            maxLength={64}
                            required
                          />
                        </label>
                        <label>
                          Senha SSH
                          <input
                            type="password"
                            autoComplete="off"
                            value={credentials.password}
                            onChange={(event) =>
                              setCredentials((current) => ({
                                ...current,
                                password: event.target.value,
                              }))
                            }
                            maxLength={256}
                          />
                          <small>
                            No roteador de laboratório atual, `admin` sem senha
                            foi validado.
                          </small>
                        </label>
                        <button
                          className="button button-primary"
                          type="submit"
                          disabled={!device.available || connecting}
                        >
                          {connecting ? "Conectando…" : "Conectar por SSH"}
                        </button>
                      </form>
                    )}
                  </article>
                ))
              )}
              {message && (
                <p
                  className={connected ? "workspace-message success" : "workspace-message"}
                  role={connected ? "status" : "alert"}
                >
                  {message}
                </p>
              )}
              <p className="workspace-pane-footnote">
                Credenciais não são salvas e só são usadas para autenticar no
                roteador `r1`.
              </p>
            </section>

            <section
              className="workspace-pane terminal-pane"
              aria-labelledby="terminal-pane-title"
            >
              <header className="workspace-pane-heading">
                <div>
                  <p className="panel-kicker">02 · SESSÃO SSH</p>
                  <h2 id="terminal-pane-title">Terminal</h2>
                </div>
                <button
                  className="button button-outline workspace-add-terminal"
                  type="button"
                  onClick={openTerminal}
                >
                  + Nova janela
                </button>
              </header>

              <div
                className="terminal-tabs"
                role="tablist"
                aria-label="Janelas do terminal"
              >
                {terminals.map((terminal) => (
                  <div
                    className={
                      terminal.id === activeTerminalId
                        ? "terminal-tab active"
                        : "terminal-tab"
                    }
                    key={terminal.id}
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={terminal.id === activeTerminalId}
                      onClick={() => setActiveTerminalId(terminal.id)}
                    >
                      {terminal.title}
                    </button>
                    <button
                      className="terminal-tab-close"
                      type="button"
                      aria-label={`Fechar ${terminal.title}`}
                      onClick={() => closeTerminal(terminal.id)}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              {activeTerminal ? (
                <form className="command-draft" onSubmit={executeCommand}>
                  <div className="command-context">
                    <span
                      className={
                        connected
                          ? "command-context-dot connected"
                          : "command-context-dot"
                      }
                      aria-hidden="true"
                    ></span>
                    {connected
                      ? `SSH validado · ${selectedDevice?.address || "r1"}`
                      : "Conecte-se ao roteador para executar consultas"}
                  </div>
                  <label
                    className="command-draft-label"
                    htmlFor="router-command"
                  >
                    Comando de leitura
                  </label>
                  <select
                    id="router-command"
                    value={activeTerminal.commandId}
                    onChange={(event) =>
                      updateTerminal(activeTerminalId, (terminal) => ({
                        ...terminal,
                        commandId: event.target.value,
                      }))
                    }
                  >
                    {READ_COMMANDS.map(({ id, label }) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <div className="terminal-panel" aria-live="polite">
                    {activeTerminal.entries.length === 0 ? (
                      <p className="terminal-output-empty">
                        {connected
                          ? "Conexão verificada. Selecione uma consulta e execute."
                          : "Aguardando conexão SSH…"}
                      </p>
                    ) : (
                      activeTerminal.entries.map((entry) => (
                        <div className="terminal-output-entry" key={entry.id}>
                          <div className="terminal-output-prompt">
                            <span>admin@r1</span> $ {entry.command}
                            <time>{entry.time}</time>
                          </div>
                          <pre>{entry.output}</pre>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="command-draft-footer">
                    <span>Somente consultas RouterOS pré-aprovadas.</span>
                    <button
                      className="button button-primary"
                      type="submit"
                      disabled={!connected || executing}
                    >
                      {executing ? "Executando…" : "Executar consulta"}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="workspace-empty terminal-empty">
                  Todas as janelas foram fechadas. Abra uma nova para continuar.
                </div>
              )}
            </section>

            <section
              className="workspace-pane history-pane"
              aria-labelledby="history-pane-title"
            >
              <header className="workspace-pane-heading">
                <div>
                  <p className="panel-kicker">03 · COMPARTILHADO</p>
                  <h2 id="history-pane-title">Histórico</h2>
                </div>
                <span className="workspace-pane-count">{history.length}</span>
              </header>
              <p className="history-description">
                Consultas de todas as janelas desta página.
              </p>
              <div className="command-history-list" aria-live="polite">
                {history.length === 0 ? (
                  <p className="workspace-empty">
                    As consultas executadas aparecerão aqui e podem ser
                    reaplicadas na janela ativa.
                  </p>
                ) : (
                  history.map((entry) => (
                    <article className="command-history-item" key={entry.id}>
                      <div className="command-history-meta">
                        <span>r1 · {entry.time}</span>
                      </div>
                      <pre>{entry.command}</pre>
                      <button
                        className="history-apply-button"
                        type="button"
                        disabled={!activeTerminal}
                        onClick={() =>
                          applyHistoryCommand(entry.commandId)
                        }
                      >
                        Aplicar na janela ativa <span aria-hidden="true">→</span>
                      </button>
                    </article>
                  ))
                )}
              </div>
              <p className="workspace-pane-footnote">
                Histórico compartilhado em memória enquanto a página estiver
                aberta.
              </p>
            </section>
          </section>
        </>
      )}
    </main>
  );
}
