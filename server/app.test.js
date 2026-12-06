import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "./app.js";
import { hashPassword, verifyPassword } from "./passwords.js";

const environment = {
  FRONTEND_ORIGIN: "http://localhost:5173",
  NODE_ENV: "test",
  COOKIE_SECURE: "false",
  COOKIE_SAME_SITE: "lax",
};

const makePrisma = () => ({
  user: {
    create: vi.fn(),
    findUnique: vi.fn(),
  },
  session: {
    create: vi.fn().mockResolvedValue({}),
    findUnique: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
  },
  subnetwork: {
    findMany: vi.fn().mockResolvedValue([]),
    create: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
  },
});

const authCookie = "hippogriff_session=test-session-token";

const makeAuthenticatedApp = (prisma, userId = "user-1") => {
  prisma.session.findUnique.mockResolvedValue({
    id: "session-1",
    expiresAt: new Date(Date.now() + 60_000),
    user: { id: userId, name: "Ana", email: "ana@example.com" },
  });
  return createApp({ prisma, environment });
};

describe("Express API", () => {
  it("exposes a JSON health endpoint", async () => {
    const app = createApp({ prisma: makePrisma(), environment });

    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
    expect(response.headers["content-type"]).toMatch(/application\/json/);
  });

  it("registers an account with a password hash and an HttpOnly session cookie", async () => {
    const prisma = makePrisma();
    prisma.user.create.mockImplementation(async ({ data }) => ({
      id: "user-1",
      name: data.name,
      email: data.email,
    }));
    const app = createApp({ prisma, environment });

    const response = await request(app).post("/api/auth/register").send({
      name: "  Ana  ",
      email: " ANA@example.com ",
      password: "a-strong-password",
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({
      id: "user-1",
      name: "Ana",
      email: "ana@example.com",
    });
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "ana@example.com",
          passwordHash: expect.not.stringContaining("a-strong-password"),
        }),
        select: { id: true, name: true, email: true },
      }),
    );
    expect(await verifyPassword(
      "a-strong-password",
      prisma.user.create.mock.calls[0][0].data.passwordHash,
    )).toBe(true);
    expect(response.headers["set-cookie"][0]).toContain("HttpOnly");
    expect(response.body.user).not.toHaveProperty("passwordHash");
  });

  it("rejects passwords that are too short before creating the user", async () => {
    const prisma = makePrisma();
    const app = createApp({ prisma, environment });

    const response = await request(app).post("/api/auth/register").send({
      name: "Ana",
      email: "ana@example.com",
      password: "short",
    });

    expect(response.status).toBe(400);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it("rejects an incorrect password with a generic login message", async () => {
    const prisma = makePrisma();
    prisma.user.findUnique.mockResolvedValue({
      id: "user-1",
      name: "Ana",
      email: "ana@example.com",
      passwordHash: await hashPassword("correct-password"),
    });
    const app = createApp({ prisma, environment });

    const response = await request(app).post("/api/auth/login").send({
      email: "ana@example.com",
      password: "wrong-password",
    });

    expect(response.status).toBe(401);
    expect(response.body.error).toBe("E-mail ou senha não conferem.");
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it("loads the current user from the server-side session", async () => {
    const prisma = makePrisma();
    const app = makeAuthenticatedApp(prisma);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      id: "user-1",
      name: "Ana",
      email: "ana@example.com",
    });
  });

  it("lists subnetwork records scoped to the authenticated user", async () => {
    const prisma = makePrisma();
    prisma.subnetwork.findMany.mockResolvedValue([{ id: "sub-1" }]);
    const app = makeAuthenticatedApp(prisma, "user-7");

    const response = await request(app)
      .get("/api/subnetworks")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    expect(prisma.subnetwork.findMany).toHaveBeenCalledWith({
      where: { userId: "user-7" },
      orderBy: { createdAt: "desc" },
    });
  });

  it("does not allow a user to edit another user's subnetwork", async () => {
    const prisma = makePrisma();
    prisma.subnetwork.findFirst.mockResolvedValue(null);
    const app = makeAuthenticatedApp(prisma, "user-7");

    const response = await request(app)
      .patch("/api/subnetworks/owned-by-someone-else")
      .set("Cookie", authCookie)
      .send({
        name: "Plano",
        ipv4: "192.168.1.0",
        cidr: 24,
        requiredHosts: 10,
        result: {},
        requirements: [],
        allocations: [],
      });

    expect(response.status).toBe(404);
    expect(prisma.subnetwork.findFirst).toHaveBeenCalledWith({
      where: { id: "owned-by-someone-else", userId: "user-7" },
      select: { id: true },
    });
    expect(prisma.subnetwork.update).not.toHaveBeenCalled();
  });

  it("requires authentication for subnetwork routes", async () => {
    const prisma = makePrisma();
    const app = createApp({ prisma, environment });

    const response = await request(app).get("/api/subnetworks");

    expect(response.status).toBe(401);
    expect(prisma.subnetwork.findMany).not.toHaveBeenCalled();
  });
});
