import { prisma } from "../config/prisma.js";

const publicUserFields = { id: true, name: true, email: true };

export const createSessionRecord = ({ tokenHash, userId, expiresAt }) =>
  prisma.session.create({ data: { tokenHash, userId, expiresAt } });

export const findSessionByTokenHash = (tokenHash) =>
  prisma.session.findUnique({
    where: { tokenHash },
    include: { user: { select: publicUserFields } },
  });

export const deleteSession = (id) => prisma.session.delete({ where: { id } });

export const deleteSessionsByTokenHash = (tokenHash) =>
  prisma.session.deleteMany({ where: { tokenHash } });
