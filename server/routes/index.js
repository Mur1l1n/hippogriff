import { Router } from "express";
import { createAuthRouter } from "./auth.js";
import { createSubnetworksRouter } from "./subnetworks.js";

export function createApiRouter(dependencies) {
  const router = Router();

  router.get("/health", (_request, response) => {
    response.json({ status: "ok" });
  });
  router.use("/auth", createAuthRouter(dependencies));
  router.use("/subnetworks", createSubnetworksRouter(dependencies));

  return router;
}
