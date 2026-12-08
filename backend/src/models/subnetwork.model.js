import { prisma } from "../config/prisma.js";

export const findSubnetworksByUser = (userId) =>
  prisma.subnetwork.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

export const createSubnetwork = (data) =>
  prisma.subnetwork.create({ data });

export const findOwnedSubnetwork = (id, userId) =>
  prisma.subnetwork.findFirst({
    where: { id, userId },
    select: { id: true },
  });

export const updateSubnetwork = (id, data) =>
  prisma.subnetwork.update({ where: { id }, data });

export const deleteOwnedSubnetwork = (id, userId) =>
  prisma.subnetwork.deleteMany({ where: { id, userId } });
