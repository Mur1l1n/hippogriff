const API_URL = import.meta.env.VITE_API_URL || "/api";

export async function http(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  if (response.status === 204) return null;

  const payload = await response.json();
  if (!response.ok) {
    const error = new Error(
      payload.message ||
        `Não foi possível acessar o serviço (HTTP ${response.status}).`,
    );
    error.status = response.status;
    throw error;
  }
  return payload;
}
