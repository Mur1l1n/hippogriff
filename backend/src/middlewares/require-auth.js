import { getSessionUser } from "../services/auth.service.js";
import { AppError } from "../utils/app-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import { readSessionCookie } from "../auth/session.js";

export const requireAuth = asyncHandler(async (request, _response, next) => {
  const token = readSessionCookie(request);
  if (!token) throw new AppError("Faça login para continuar.", 401);

  const { user, sessionId } = await getSessionUser(token);
  request.user = user;
  request.sessionId = sessionId;
  next();
});
