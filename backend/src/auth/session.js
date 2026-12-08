import { createHash } from "node:crypto";
import { AppError } from "../utils/app-error.js";

const SESSION_COOKIE = "hippogriff_session";
const SESSION_LIFETIME_SECONDS = 7 * 24 * 60 * 60;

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
    throw new AppError("COOKIE_SAME_SITE deve ser lax, strict ou none.");
  }

  const secure =
    environment.COOKIE_SECURE === "true" ||
    (environment.COOKIE_SECURE !== "false" &&
      environment.NODE_ENV === "production");
  if (sameSite.toLowerCase() === "none" && !secure) {
    throw new AppError(
      "Cookies SameSite=None precisam usar COOKIE_SECURE=true.",
    );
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

export const setSessionCookie = (response, token, environment) =>
  writeSessionCookie(
    response,
    token,
    environment,
    SESSION_LIFETIME_SECONDS,
  );

export const clearSessionCookie = (response, environment) =>
  writeSessionCookie(response, "", environment, 0);
