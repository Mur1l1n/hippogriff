import { randomBytes } from "node:crypto";
import {
  createSessionRecord,
  deleteSession,
  deleteSessionsByTokenHash,
  findSessionByTokenHash,
} from "../models/session.model.js";
import { createUser, findUserByEmail } from "../models/user.model.js";
import { hashPassword, verifyPassword } from "../passwords.js";
import { AppError } from "../utils/app-error.js";
import { hashToken } from "../auth/session.js";

const SESSION_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;

async function createAuthenticatedSession(userId) {
  const token = randomBytes(32).toString("base64url");
  await createSessionRecord({
    tokenHash: hashToken(token),
    userId,
    expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS),
  });
  return token;
}

export async function register({ name, email, password }) {
  let user;
  try {
    user = await createUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash: await hashPassword(password),
    });
  } catch (error) {
    if (error.code === "P2002") {
      throw new AppError("Este e-mail já está cadastrado.", 409);
    }
    throw error;
  }

  const token = await createAuthenticatedSession(user.id);
  return { user, token };
}

export async function login({ email, password }) {
  const user = await findUserByEmail(email.trim().toLowerCase());
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    throw new AppError("E-mail ou senha não conferem.", 401);
  }

  const token = await createAuthenticatedSession(user.id);
  return {
    user: { id: user.id, name: user.name, email: user.email },
    token,
  };
}

export async function getSessionUser(token) {
  const session = await findSessionByTokenHash(hashToken(token));
  if (!session) {
    throw new AppError("Sessão inválida. Entre novamente.", 401);
  }
  if (session.expiresAt <= new Date()) {
    await deleteSession(session.id);
    throw new AppError("Sua sessão expirou. Entre novamente.", 401);
  }

  return { user: session.user, sessionId: session.id };
}

export async function logout(token) {
  if (token) await deleteSessionsByTokenHash(hashToken(token));
}
