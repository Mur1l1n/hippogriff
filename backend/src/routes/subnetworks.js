import { Router } from "express";
import * as subnetworkController from "../controllers/subnetwork.controller.js";
import { requireAuth } from "../middlewares/require-auth.js";
import { validateSubnetworkBody } from "../middlewares/validate.js";
import { asyncHandler } from "../utils/async-handler.js";

export function createSubnetworksRouter() {
  const router = Router();

  router.use(requireAuth);
  router.get("/", asyncHandler(subnetworkController.list));
  router.post(
    "/",
    validateSubnetworkBody,
    asyncHandler(subnetworkController.create),
  );
  router.patch(
    "/:id",
    validateSubnetworkBody,
    asyncHandler(subnetworkController.update),
  );
  router.delete("/:id", asyncHandler(subnetworkController.remove));

  return router;
}
