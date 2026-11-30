const API_URL = import.meta.env.VITE_API_URL || "/api";

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (response.status === 204) return null;

  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(
      payload.error || `Não foi possível acessar o serviço (HTTP ${response.status}).`,
    );
    error.status = response.status;
    throw error;
  }
  return payload;
}

export async function registerUser(credentials) {
  const { user } = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
  return user;
}

export async function loginUser(credentials) {
  const { user } = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
  return user;
}

export async function getCurrentUser() {
  const { user } = await request("/auth/me");
  return user;
}

export function logoutUser() {
  return request("/auth/logout", { method: "POST" });
}

export function getSubnetworks() {
  return request("/subnetworks");
}

export function saveSubnetwork(subnetwork) {
  return request("/subnetworks", {
    method: "POST",
    body: JSON.stringify(subnetwork),
  });
}

export function updateSubnetwork(id, subnetwork) {
  return request(`/subnetworks/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(subnetwork),
  });
}

export function deleteSubnetwork(id) {
  return request(`/subnetworks/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
