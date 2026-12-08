import { afterEach, describe, expect, it, vi } from "vitest";
import {
  deleteSubnetwork,
  getSubnetworks,
  loginUser,
  saveSubnetwork,
  updateSubnetwork,
} from "./accountService.js";

afterEach(() => vi.unstubAllGlobals());

const mockResponse = (payload, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => payload,
});

describe("IPv4 API client", () => {
  it("requests only the signed-in user's subnetworks and includes cookies", async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    await getSubnetworks();

    expect(fetchMock.mock.calls[0][0]).toBe("/api/subnetworks");
    expect(fetchMock.mock.calls[0][1].credentials).toBe("include");
  });

  it("saves a subnetwork without trusting a user id from the client", async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse({ id: "sub-1" }, 201));
    vi.stubGlobal("fetch", fetchMock);

    await saveSubnetwork({
      name: "Escritório",
      ipv4: "192.168.1.0",
      cidr: 24,
      requiredHosts: 10,
      result: {},
      requirements: [],
      allocations: [],
    });

    const [, options] = fetchMock.mock.calls[0];
    expect(fetchMock.mock.calls[0][0]).toBe("/api/subnetworks");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).not.toHaveProperty("userId");
  });

  it("logs in through the API and relies on its session cookie", async () => {
    const user = { id: "user-1", name: "Ana", email: "ana@example.com" };
    const fetchMock = vi.fn().mockResolvedValue(mockResponse({ user }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      loginUser({ email: user.email, password: "example-password" }),
    ).resolves.toEqual(user);

    expect(fetchMock.mock.calls[0][0]).toBe("/api/auth/login");
    expect(fetchMock.mock.calls[0][1].credentials).toBe("include");
  });

  it("updates a saved subnetwork with PATCH", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(mockResponse({ id: "sub-1" }));
    vi.stubGlobal("fetch", fetchMock);

    await updateSubnetwork("sub-1", {
      name: "Escritório atualizado",
      allocations: [],
    });

    expect(fetchMock.mock.calls[0][0]).toBe("/api/subnetworks/sub-1");
    expect(fetchMock.mock.calls[0][1].method).toBe("PATCH");
  });

  it("deletes a saved subnetwork with DELETE", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 204 });
    vi.stubGlobal("fetch", fetchMock);

    await deleteSubnetwork("sub-1");

    expect(fetchMock.mock.calls[0][0]).toBe("/api/subnetworks/sub-1");
    expect(fetchMock.mock.calls[0][1].method).toBe("DELETE");
  });

  it("surfaces API validation errors", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        mockResponse(
          { status: "error", message: "E-mail inválido." },
          400,
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(loginUser({ email: "invalid", password: "password" })).rejects
      .toMatchObject({ message: "E-mail inválido.", status: 400 });
  });
});
