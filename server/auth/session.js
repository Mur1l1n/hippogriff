import { createHash, randomBytes } from "node:crypto";

const SESSION_COOKIE = "hippogriff_session";
const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
export const PUBLIC_USER_SELECT = { id: true, name: true, email: true };

export const hashToken = (token) =>
  createHash("sha256").update(token).digest("hex");

export const readSessionCookie = (request) => {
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

const writeSessionCookie = (response, token, environment, maxAge) => {
  const { sameSite, secure } = cookieOptions(environment);
  const cookie = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    "Path=/api",
    "HttpOnly",
    `SameSite=${sameSite}`,
    `Max-Age=${maxAge}`,
  ];
  if (secure) cookie.push("Secure");
  response.setHeader("Set-Cookie", cookie.join("; "));
};

export const createSession = async (prisma, userId, response, environment) => {
  const token = randomBytes(32).toString("base64url");
  await prisma.session.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS),
    },
  });
  writeSessionCookie(
    response,
    token,
    environment,
    Math.floor(SESSION_LIFETIME_MS / 1000),
  );
};

export const clearSessionCookie = (response, environment) => {
  writeSessionCookie(response, "", environment, 0);
};

export const createRequireAuth = (prisma) => async (request, response, next) => {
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
