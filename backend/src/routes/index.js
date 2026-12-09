import { Router } from "express";
import { createAuthRouter } from "./auth.js";
import { createSubnetworksRouter } from "./subnetworks.js";
import { createWorkspaceRouter } from "./workspace.js";

export function createApiRouter() {
  const router = Router();

  router.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });
  router.use("/auth", createAuthRouter());
  router.use("/subnetworks", createSubnetworksRouter());
  router.use("/workspace", createWorkspaceRouter());

  return router;
}
