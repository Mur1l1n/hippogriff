import { Router } from "express";
import {
  currentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/require-auth.js";
import { validateAuth } from "../middlewares/validate.js";
import { asyncHandler } from "../utils/async-handler.js";

export function createAuthRouter() {
  const router = Router();

  router.post(
    "/register",
    validateAuth(true),
    asyncHandler(registerUser),
  );
  router.post("/login", validateAuth(false), asyncHandler(loginUser));
  router.get("/me", requireAuth, currentUser);
  router.post("/logout", asyncHandler(logoutUser));

  return router;
}
