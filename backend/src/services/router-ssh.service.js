import { createHash, timingSafeEqual } from "node:crypto";
import { createConnection } from "node:net";
import { Client } from "ssh2";
import { AppError } from "../utils/app-error.js";

const READ_ONLY_COMMANDS = Object.freeze({
  identity: "/system identity print",
  interfaces: "/interface print",
  addresses: "/ip address print",
  routes: "/ip route print",
});

export const isLabRouterCommandAllowed = (commandId) =>
  Object.hasOwn(READ_ONLY_COMMANDS, commandId);

const getRouterConfig = (environment) => ({
  host: environment.ROUTER_SSH_HOST || "127.0.0.1",
  port: Number(environment.ROUTER_SSH_PORT) || 2201,
  displayAddress:
    environment.ROUTER_SSH_DISPLAY_ADDRESS || "127.0.0.1:2201",
  fingerprint: environment.ROUTER_SSH_FINGERPRINT || "",
});

const checkPort = (host, port) =>
  new Promise((resolve) => {
    const socket = createConnection({ host, port });
    const finish = (available) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(available);
    };

    socket.setTimeout(1200);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });

export async function listLabRouters(environment) {
  const router = getRouterConfig(environment);
  return [
    {
      id: "r1",
      name: "Roteador de laboratório",
      address: router.displayAddress,
      available: await checkPort(router.host, router.port),
    },
  ];
}

const hostKeyMatches = (hostKey, expectedFingerprint) => {
  if (!expectedFingerprint) return false;

  const actual = createHash("sha256")
    .update(hostKey)
    .digest("base64")
    .replace(/=+$/, "");
  const expected = expectedFingerprint.replace(/^SHA256:/, "").replace(/=+$/, "");
  const actualBuffer = Buffer.from(actual);
  const expectedBuffer = Buffer.from(expected);

  return (
    actualBuffer.length === expectedBuffer.length &&
    timingSafeEqual(actualBuffer, expectedBuffer)
  );
};

export function runLabRouterCommand({ username, password, commandId }, environment) {
  const command = isLabRouterCommandAllowed(commandId)
    ? READ_ONLY_COMMANDS[commandId]
    : null;
  if (!command) throw new AppError("Comando de consulta não permitido.", 400);

  const router = getRouterConfig(environment);
  if (!router.fingerprint) {
    throw new AppError(
      "A impressão digital SSH do roteador não está configurada.",
      503,
    );
  }

  return new Promise((resolve, reject) => {
    const client = new Client();
    let output = "";
    let errorOutput = "";
    let settled = false;
    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(commandTimer);
      client.end();
      if (error) reject(error);
      else resolve(result);
    };

    const commandTimer = setTimeout(
      () => finish(new AppError("O comando SSH excedeu o tempo limite.", 504)),
      12000,
    );

    client.once("ready", () => {
      client.exec(command, (error, stream) => {
        if (error) {
          finish(new AppError("Não foi possível executar a consulta SSH.", 502));
          return;
        }

        stream.on("data", (chunk) => {
          if (settled) return;
          output += chunk.toString();
          if (output.length > 64 * 1024) {
            finish(new AppError("A saída SSH excedeu o limite permitido.", 502));
          }
        });
        stream.stderr.on("data", (chunk) => {
          if (settled) return;
          errorOutput += chunk.toString();
          if (errorOutput.length > 8 * 1024) {
            finish(new AppError("A saída SSH excedeu o limite permitido.", 502));
          }
        });
        stream.once("error", () =>
          finish(new AppError("A conexão SSH foi interrompida.", 502)),
        );
        stream.once("close", (code) => {
          if (code !== 0) {
            finish(
              new AppError(
                errorOutput.trim() || "A consulta SSH falhou no roteador.",
                502,
              ),
            );
            return;
          }
          finish(null, { command, output: output.trim() });
        });
      });
    });

    client.once("error", () => {
      finish(
        new AppError(
          "Falha na conexão SSH. Confira usuário, senha, disponibilidade e chave do roteador.",
          502,
        ),
      );
    });

    client.connect({
      host: router.host,
      port: router.port,
      username,
      password,
      readyTimeout: 8000,
      hostVerifier: (hostKey) => hostKeyMatches(hostKey, router.fingerprint),
    });

    client.once("close", () => {
      if (!settled) {
        finish(
          new AppError(
            "A conexão SSH foi encerrada antes da resposta do roteador.",
            502,
          ),
        );
      }
    });

  });
}
