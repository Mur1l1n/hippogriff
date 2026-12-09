import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { hashPassword, verifyPassword } from "../src/passwords.js";

const models = vi.hoisted(() => ({
  createUser: vi.fn(),
  findUserByEmail: vi.fn(),
  createSessionRecord: vi.fn(),
  findSessionByTokenHash: vi.fn(),
  deleteSession: vi.fn(),
  deleteSessionsByTokenHash: vi.fn(),
  findSubnetworksByUser: vi.fn(),
  createSubnetwork: vi.fn(),
  findOwnedSubnetwork: vi.fn(),
  updateSubnetwork: vi.fn(),
  deleteOwnedSubnetwork: vi.fn(),
}));

const routerService = vi.hoisted(() => ({
  listLabRouters: vi.fn(),
  isLabRouterCommandAllowed: vi.fn(),
  runLabRouterCommand: vi.fn(),
}));

vi.mock("../src/models/user.model.js", () => ({
  createUser: models.createUser,
  findUserByEmail: models.findUserByEmail,
}));
vi.mock("../src/models/session.model.js", () => ({
  createSessionRecord: models.createSessionRecord,
  findSessionByTokenHash: models.findSessionByTokenHash,
  deleteSession: models.deleteSession,
  deleteSessionsByTokenHash: models.deleteSessionsByTokenHash,
}));
vi.mock("../src/models/subnetwork.model.js", () => ({
  findSubnetworksByUser: models.findSubnetworksByUser,
  createSubnetwork: models.createSubnetwork,
  findOwnedSubnetwork: models.findOwnedSubnetwork,
  updateSubnetwork: models.updateSubnetwork,
  deleteOwnedSubnetwork: models.deleteOwnedSubnetwork,
}));
vi.mock("../src/services/router-ssh.service.js", () => routerService);

const environment = {
  FRONTEND_ORIGIN: "http://localhost:5173",
  NODE_ENV: "test",
  COOKIE_SECURE: "false",
  COOKIE_SAME_SITE: "lax",
};

const authCookie = "hippogriff_session=test-session-token";

const makeAuthenticatedApp = (userId = "user-1") => {
  models.findSessionByTokenHash.mockResolvedValue({
    id: "session-1",
    expiresAt: new Date(Date.now() + 60_000),
    user: { id: userId, name: "Ana", email: "ana@example.com" },
  });
  return createApp({ environment });
};

beforeEach(() => {
  vi.resetAllMocks();
  routerService.isLabRouterCommandAllowed.mockImplementation((commandId) =>
    ["identity", "interfaces", "addresses", "routes"].includes(commandId),
  );
  models.createUser.mockImplementation(async ({ name, email }) => ({
    id: "user-1",
    name,
    email,
  }));
  models.createSessionRecord.mockResolvedValue({});
  models.findUserByEmail.mockResolvedValue(null);
  models.findSessionByTokenHash.mockResolvedValue(null);
  models.deleteSession.mockResolvedValue({});
  models.deleteSessionsByTokenHash.mockResolvedValue({ count: 1 });
  models.findSubnetworksByUser.mockResolvedValue([]);
  models.createSubnetwork.mockResolvedValue({ id: "sub-1" });
  models.findOwnedSubnetwork.mockResolvedValue({ id: "sub-1" });
  models.updateSubnetwork.mockResolvedValue({ id: "sub-1" });
  models.deleteOwnedSubnetwork.mockResolvedValue({ count: 1 });
});

describe("Express API", () => {
  it("exposes a JSON health endpoint", async () => {
    const app = createApp({ environment });

    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok" });
    expect(response.headers["content-type"]).toMatch(/application\/json/);
  });

  it("registers an account with a password hash and an HttpOnly session cookie", async () => {
    const app = createApp({ environment });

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
    const [{ passwordHash, ...createdUser }] = models.createUser.mock.calls[0];
    expect(createdUser).toEqual({
      name: "Ana",
      email: "ana@example.com",
    });
    expect(passwordHash).not.toContain("a-strong-password");
    expect(await verifyPassword("a-strong-password", passwordHash)).toBe(true);
    expect(models.createSessionRecord).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user-1" }),
    );
    expect(response.headers["set-cookie"][0]).toContain("HttpOnly");
    expect(response.body.user).not.toHaveProperty("passwordHash");
  });

  it("completes registration, login, session lookup, and logout", async () => {
    let user;
    let activeSession;
    models.createUser.mockImplementation(async ({ name, email, passwordHash }) => {
      user = { id: "user-1", name, email, passwordHash };
      return { id: user.id, name: user.name, email: user.email };
    });
    models.findUserByEmail.mockImplementation(async (email) =>
      user?.email === email ? user : null,
    );
    models.createSessionRecord.mockImplementation(async (session) => {
      activeSession = { ...session, id: "session-1" };
      return activeSession;
    });
    models.findSessionByTokenHash.mockImplementation(async (tokenHash) =>
      activeSession?.tokenHash === tokenHash
        ? {
            ...activeSession,
            user: { id: user.id, name: user.name, email: user.email },
          }
        : null,
    );
    models.deleteSessionsByTokenHash.mockImplementation(async (tokenHash) => {
      if (activeSession?.tokenHash !== tokenHash) return { count: 0 };
      activeSession = null;
      return { count: 1 };
    });

    const app = createApp({ environment });
    const agent = request.agent(app);
    const credentials = {
      name: "Ana",
      email: "ana@example.com",
      password: "a-strong-password",
    };

    const registration = await agent.post("/api/auth/register").send(credentials);
    expect(registration.status).toBe(201);
    expect(registration.body.user).toEqual({
      id: "user-1",
      name: "Ana",
      email: "ana@example.com",
    });

    const login = await agent.post("/api/auth/login").send({
      email: credentials.email,
      password: credentials.password,
    });
    expect(login.status).toBe(200);
    expect(login.body.user).toEqual(registration.body.user);

    const currentUser = await agent.get("/api/auth/me");
    expect(currentUser.status).toBe(200);
    expect(currentUser.body.user).toEqual(registration.body.user);

    const logout = await agent.post("/api/auth/logout");
    expect(logout.status).toBe(204);

    const afterLogout = await agent.get("/api/auth/me");
    expect(afterLogout.status).toBe(401);
  });

  it("rejects passwords that are too short before creating the user", async () => {
    const app = createApp({ environment });

    const response = await request(app).post("/api/auth/register").send({
      name: "Ana",
      email: "ana@example.com",
      password: "short",
    });

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      status: "error",
      message: expect.any(String),
    });
    expect(models.createUser).not.toHaveBeenCalled();
  });

  it("rejects an incorrect password with a generic login message", async () => {
    models.findUserByEmail.mockResolvedValue({
      id: "user-1",
      name: "Ana",
      email: "ana@example.com",
      passwordHash: await hashPassword("correct-password"),
    });
    const app = createApp({ environment });

    const response = await request(app).post("/api/auth/login").send({
      email: "ana@example.com",
      password: "wrong-password",
    });

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("E-mail ou senha não conferem.");
    expect(models.createSessionRecord).not.toHaveBeenCalled();
  });

  it("loads the current user from the server-side session", async () => {
    const app = makeAuthenticatedApp();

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

  it("lists the configured lab router for authenticated users", async () => {
    routerService.listLabRouters.mockResolvedValue([
      {
        id: "r1",
        name: "Roteador de laboratório",
        address: "127.0.0.1:2201",
        available: true,
      },
    ]);
    const app = makeAuthenticatedApp();

    const response = await request(app)
      .get("/api/workspace/devices")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    expect(response.body[0]).toMatchObject({
      id: "r1",
      address: "127.0.0.1:2201",
      available: true,
    });
  });

  it("requires login before opening a router connection", async () => {
    const app = createApp({ environment });

    const response = await request(app).post(
      "/api/workspace/devices/r1/commands",
    );

    expect(response.status).toBe(401);
    expect(routerService.runLabRouterCommand).not.toHaveBeenCalled();
  });

  it("runs an allowlisted read-only router command with submitted credentials", async () => {
    routerService.runLabRouterCommand.mockResolvedValue({
      command: "/interface print",
      output: "ether1",
    });
    const app = makeAuthenticatedApp();

    const response = await request(app)
      .post("/api/workspace/devices/r1/commands")
      .set("Cookie", authCookie)
      .send({
        username: "admin",
        password: "",
        commandId: "interfaces",
      });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      command: "/interface print",
      output: "ether1",
    });
    expect(routerService.runLabRouterCommand).toHaveBeenCalledWith(
      { username: "admin", password: "", commandId: "interfaces" },
      environment,
    );
  });

  it("rejects arbitrary commands before opening an SSH connection", async () => {
    const app = makeAuthenticatedApp();

    const response = await request(app)
      .post("/api/workspace/devices/r1/commands")
      .set("Cookie", authCookie)
      .send({
        username: "admin",
        password: "",
        commandId: "/system reboot",
      });

    expect(response.status).toBe(400);
    expect(routerService.runLabRouterCommand).not.toHaveBeenCalled();
  });

  it("lists subnetwork records scoped to the authenticated user", async () => {
    const app = makeAuthenticatedApp("user-7");

    const response = await request(app)
      .get("/api/subnetworks")
      .set("Cookie", authCookie);

    expect(response.status).toBe(200);
    expect(models.findSubnetworksByUser).toHaveBeenCalledWith("user-7");
  });

  it("does not allow a user to edit another user's subnetwork", async () => {
    models.findOwnedSubnetwork.mockResolvedValue(null);
    const app = makeAuthenticatedApp("user-7");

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
    expect(models.findOwnedSubnetwork).toHaveBeenCalledWith(
      "owned-by-someone-else",
      "user-7",
    );
    expect(models.updateSubnetwork).not.toHaveBeenCalled();
  });

  it("requires authentication for subnetwork routes", async () => {
    const app = createApp({ environment });

    const response = await request(app).get("/api/subnetworks");

    expect(response.status).toBe(401);
    expect(models.findSubnetworksByUser).not.toHaveBeenCalled();
  });
});
