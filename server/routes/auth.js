import { Router } from "express";
import {
  clearSessionCookie,
  createRequireAuth,
  createSession,
  hashToken,
  PUBLIC_USER_SELECT,
  readSessionCookie,
} from "../auth/session.js";
import { hashPassword, verifyPassword } from "../passwords.js";
import { validateCredentials } from "../validators.js";

export function createAuthRouter({ prisma, environment }) {
  const router = Router();
  const requireAuth = createRequireAuth(prisma);

  router.post("/register", async (request, response) => {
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

  router.post("/login", async (request, response) => {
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

  router.get("/me", requireAuth, (request, response) => {
    response.json({ user: request.user });
  });

  router.post("/logout", async (request, response) => {
    const token = readSessionCookie(request);
    if (token) {
      await prisma.session.deleteMany({
        where: { tokenHash: hashToken(token) },
      });
    }
    clearSessionCookie(response, environment);
    response.status(204).end();
  });

  return router;
}
