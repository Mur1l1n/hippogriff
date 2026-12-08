import {
  login,
  logout,
  register,
} from "../services/auth.service.js";
import {
  clearSessionCookie,
  readSessionCookie,
  setSessionCookie,
} from "../auth/session.js";

export async function registerUser(request, response) {
  const { user, token } = await register(request.body);
  setSessionCookie(response, token, request.app.locals.environment);
  response.status(201).json({ user });
}

export async function loginUser(request, response) {
  const { user, token } = await login(request.body);
  setSessionCookie(response, token, request.app.locals.environment);
  response.json({ user });
}

export function currentUser(request, response) {
  response.json({ user: request.user });
}

export async function logoutUser(request, response) {
  await logout(readSessionCookie(request));
  clearSessionCookie(response, request.app.locals.environment);
  response.status(204).end();
}
