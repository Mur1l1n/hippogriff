import { Router } from "express";
import { createRequireAuth } from "../auth/session.js";
import { validateSubnetwork } from "../validators.js";

export function createSubnetworksRouter({ prisma }) {
  const router = Router();
  const requireAuth = createRequireAuth(prisma);

  router.get("/", requireAuth, async (request, response) => {
    const subnetworks = await prisma.subnetwork.findMany({
      where: { userId: request.user.id },
      orderBy: { createdAt: "desc" },
    });
    response.json(subnetworks);
  });

  router.post("/", requireAuth, async (request, response) => {
    const validated = validateSubnetwork(request.body);
    if (validated.error) {
      response.status(400).json({ error: validated.error });
      return;
    }
    const subnetwork = await prisma.subnetwork.create({
      data: { ...validated.data, userId: request.user.id },
    });
    response.status(201).json(subnetwork);
  });

  router.patch("/:id", requireAuth, async (request, response) => {
    const validated = validateSubnetwork(request.body);
    if (validated.error) {
      response.status(400).json({ error: validated.error });
      return;
    }
    const ownedSubnetwork = await prisma.subnetwork.findFirst({
      where: { id: request.params.id, userId: request.user.id },
      select: { id: true },
    });
    if (!ownedSubnetwork) {
      response.status(404).json({ error: "Sub-rede não encontrada." });
      return;
    }
    const subnetwork = await prisma.subnetwork.update({
      where: { id: ownedSubnetwork.id },
      data: validated.data,
    });
    response.json(subnetwork);
  });

  router.delete("/:id", requireAuth, async (request, response) => {
    const result = await prisma.subnetwork.deleteMany({
      where: { id: request.params.id, userId: request.user.id },
    });
    if (result.count === 0) {
      response.status(404).json({ error: "Sub-rede não encontrada." });
      return;
    }
    response.status(204).end();
  });

  return router;
}
