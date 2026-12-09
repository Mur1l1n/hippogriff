import { Router } from "express";
import { requireAuth } from "../middlewares/require-auth.js";
import { AppError } from "../utils/app-error.js";
import { asyncHandler } from "../utils/async-handler.js";
import {
  listLabRouters,
  isLabRouterCommandAllowed,
  runLabRouterCommand,
} from "../services/router-ssh.service.js";

export function createWorkspaceRouter() {
  const router = Router();

  router.use(requireAuth);
  router.get(
    "/devices",
    asyncHandler(async (request, response) => {
      response.json(await listLabRouters(request.app.locals.environment));
    }),
  );
  router.post(
    "/devices/r1/commands",
    asyncHandler(async (request, response) => {
      const { username, password, commandId } = request.body || {};
      if (
        typeof username !== "string" ||
        username.trim().length < 1 ||
        username.length > 64 ||
        typeof password !== "string" ||
        password.length > 256 ||
        typeof commandId !== "string" ||
        !isLabRouterCommandAllowed(commandId)
      ) {
        throw new AppError("Informe usuário, senha e comando de consulta.", 400);
      }

      const result = await runLabRouterCommand(
        { username: username.trim(), password, commandId },
        request.app.locals.environment,
      );
      response.json(result);
    }),
  );

  return router;
}
