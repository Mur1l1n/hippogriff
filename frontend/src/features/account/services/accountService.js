import { http } from "../../../services/http.js";

export async function registerUser(credentials) {
  const { user } = await http("/auth/register", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
  return user;
}

export async function loginUser(credentials) {
  const { user } = await http("/auth/login", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
  return user;
}

export async function getCurrentUser() {
  const { user } = await http("/auth/me");
  return user;
}

export function logoutUser() {
  return http("/auth/logout", { method: "POST" });
}

export function getSubnetworks() {
  return http("/subnetworks");
}

export function saveSubnetwork(subnetwork) {
  return http("/subnetworks", {
    method: "POST",
    body: JSON.stringify(subnetwork),
  });
}

export function updateSubnetwork(id, subnetwork) {
  return http(`/subnetworks/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(subnetwork),
  });
}

export function deleteSubnetwork(id) {
  return http(`/subnetworks/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
