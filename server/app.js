import { createHash, randomBytes } from "node:crypto";
import cors from "cors";
import express from "express";
import { hashPassword, verifyPassword } from "./passwords.js";

const SESSION_COOKIE = "hippogriff_session";
const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const PUBLIC_USER_SELECT = { id: true, name: true, email: true };

const hashToken = (token) =>
  createHash("sha256").update(token).digest("hex");

const readSessionCookie = (request) => {
  const cookieHeader = request.headers.cookie;
  if (!cookieHeader) return null;

  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;

    if (part.slice(0, separator).trim() === SESSION_COOKIE) {
      return part.slice(separator + 1).trim() || null;
    }
  }
  return null;
};

const cookieOptions = (environment) => {
  const sameSite = environment.COOKIE_SAME_SITE || "lax";
  if (!["lax", "strict", "none"].includes(sameSite.toLowerCase())) {
    throw new Error("COOKIE_SAME_SITE deve ser lax, strict ou none.");
  }

  const secure =
    environment.COOKIE_SECURE === "true" ||
    (environment.COOKIE_SECURE !== "false" &&
      environment.NODE_ENV === "production");
  if (sameSite.toLowerCase() === "none" && !secure) {
    throw new Error("Cookies SameSite=None precisam usar COOKIE_SECURE=true.");
  }

  return { sameSite, secure };
};

const setSessionCookie = (response, token, environment) => {
  const { sameSite, secure } = cookieOptions(environment);
  const cookie = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/api",
    "HttpOnly",
    `SameSite=${sameSite}`,
    `Max-Age=${Math.floor(SESSION_LIFETIME_MS / 1000)}`,
  ];
  if (secure) cookie.push("Secure");
  response.setHeader("Set-Cookie", cookie.join("; "));
};

const clearSessionCookie = (response, environment) => {
  const { sameSite, secure } = cookieOptions(environment);
  const cookie = [
    `${SESSION_COOKIE}=`,
    "Path=/api",
    "HttpOnly",
    `SameSite=${sameSite}`,
    "Max-Age=0",
  ];
  if (secure) cookie.push("Secure");
  response.setHeader("Set-Cookie", cookie.join("; "));
};

const createSession = async (prisma, userId, response, environment) => {
  const token = randomBytes(32).toString("base64url");
  await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS),
    },
  });
  setSessionCookie(response, token, environment);
};

const validateCredentials = ({ name, email, password }, includeName) => {
  if (
    includeName &&
    (typeof name !== "string" || name.trim().length < 1 || name.trim().length > 100)
  ) {
    return "Informe um nome com até 100 caracteres.";
  }
  if (
    typeof email !== "string" ||
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return "Informe um e-mail válido.";
  }
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  ) {
    return "A senha deve ter entre 8 e 128 caracteres.";
  }
  return null;
};

const isJsonObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const validateSubnetwork = (body) => {
  if (
    typeof body?.name !== "string" ||
    body.name.trim().length < 1 ||
    body.name.trim().length > 120
  ) {
    return { error: "Informe um nome de planejamento com até 120 caracteres." };
  }
  if (
    typeof body.ipv4 !== "string" ||
    body.ipv4.length < 7 ||
    body.ipv4.length > 15
  ) {
    return { error: "Informe um endereço IPv4 válido." };
  }
  if (!Number.isInteger(body.cidr) || body.cidr < 0 || body.cidr > 32) {
    return { error: "O CIDR deve ser um número inteiro entre 0 e 32." };
  }
  if (
    !Number.isInteger(body.requiredHosts) ||
    body.requiredHosts < 0 ||
    !isJsonObject(body.result) ||
    !Array.isArray(body.requirements) ||
    !Array.isArray(body.allocations)
  ) {
    return { error: "Os dados do planejamento estão incompletos ou inválidos." };
  }

  return {
    data: {
      name: body.name.trim(),
      ipv4: body.ipv4,
      cidr: body.cidr,
      requiredHosts: body.requiredHosts,
      result: body.result,
      requirements: body.requirements,
      allocations: body.allocations,
    },
  };
};

export function createApp({ prisma, environment = process.env }) {
  const app = express();
  const allowedOrigin = environment.FRONTEND_ORIGIN || "http://localhost:5173";

  app.use(cors({ origin: allowedOrigin, credentials: true }));
  app.use(express.json({ limit: "256kb" }));

  const requireAuth = async (request, response, next) => {
    const token = readSessionCookie(request);
    if (!token) {
      response.status(401).json({ error: "Faça login para continuar." });
      return;
    }

    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      include: { user: { select: PUBLIC_USER_SELECT } },
    });
    if (!session) {
      response.status(401).json({ error: "Sessão inválida. Entre novamente." });
      return;
    }
    if (session.expiresAt <= new Date()) {
      await prisma.session.delete({ where: { id: session.id } });
      response.status(401).json({ error: "Sua sessão expirou. Entre novamente." });
      return;
    }

    request.user = session.user;
    request.sessionId = session.id;
    next();
  };

  app.get("/api/health", (_request, response) => {
    response.json({ status: "ok" });
  });

  app.post("/api/auth/register", async (request, response) => {
    const validationError = validateCredentials(request.body || {}, true);
    if (validationError) {
      response.status(400).json({ error: validationError });
      return;
    }

    const email = request.body.email.trim().toLowerCase();
    const passwordHash = await hashPassword(request.body.password);
    let user;
    try {
      user = await prisma.user.create({
        data: {
          name: request.body.name.trim(),
          email,
          passwordHash,
        },
        select: PUBLIC_USER_SELECT,
      });
    } catch (error) {
      if (error.code === "P2002") {
        response.status(409).json({ error: "Este e-mail já está cadastrado." });
        return;
      }
      throw error;
    }

    await createSession(prisma, user.id, response, environment);
    response.status(201).json({ user });
  });

  app.post("/api/auth/login", async (request, response) => {
    const validationError = validateCredentials(request.body || {}, false);
    if (validationError) {
      response.status(400).json({ error: validationError });
      return;
    }

    const email = request.body.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(request.body.password, user.passwordHash))) {
      response.status(401).json({ error: "E-mail ou senha não conferem." });
      return;
    }

    await createSession(prisma, user.id, response, environment);
    response.json({ user: { id: user.id, name: user.name, email: user.email } });
  });

  app.get("/api/auth/me", requireAuth, (request, response) => {
    response.json({ user: request.user });
  });

  app.post("/api/auth/logout", async (request, response) => {
    const token = readSessionCookie(request);
    if (token) {
      await prisma.session.deleteMany({
        where: { tokenHash: hashToken(token) },
      });
    }
    clearSessionCookie(response, environment);
    response.status(204).end();
  });

  app.get("/api/subnetworks", requireAuth, async (request, response) => {
    const subnetworks = await prisma.subnetwork.findMany({
      where: { userId: request.user.id },
      orderBy: { createdAt: "desc" },
    });
    response.json(subnetworks);
  });

  app.post("/api/subnetworks", requireAuth, async (request, response) => {
    const validated = validateSubnetwork(request.body);
    if (validated.error) {
      response.status(400).json({ error: validated.error });
      return;
    }
    const subnetwork = await prisma.subnetwork.create({
      data: { ...validated.data, userId: request.user.id },
    });
    response.status(201).json(subnetwork);
  });

  app.patch("/api/subnetworks/:id", requireAuth, async (request, response) => {
    const validated = validateSubnetwork(request.body);
    if (validated.error) {
      response.status(400).json({ error: validated.error });
      return;
    }
    const ownedSubnetwork = await prisma.subnetwork.findFirst({
      where: { id: request.params.id, userId: request.user.id },
      select: { id: true },
    });
    if (!ownedSubnetwork) {
      response.status(404).json({ error: "Sub-rede não encontrada." });
      return;
    }
    const subnetwork = await prisma.subnetwork.update({
      where: { id: ownedSubnetwork.id },
      data: validated.data,
    });
    response.json(subnetwork);
  });

  app.delete("/api/subnetworks/:id", requireAuth, async (request, response) => {
    const result = await prisma.subnetwork.deleteMany({
      where: { id: request.params.id, userId: request.user.id },
    });
    if (result.count === 0) {
      response.status(404).json({ error: "Sub-rede não encontrada." });
      return;
    }
    response.status(204).end();
  });

  app.use((error, _request, response, _next) => {
    if (response.headersSent) return;
    if (error.type === "entity.parse.failed") {
      response.status(400).json({ error: "O corpo da requisição não é um JSON válido." });
      return;
    }
    if (error.type === "entity.too.large") {
      response.status(413).json({ error: "O conteúdo enviado excede o limite permitido." });
      return;
    }
    console.error(error);
    response.status(500).json({ error: "Ocorreu um erro interno no servidor." });
  });

  return app;
}
