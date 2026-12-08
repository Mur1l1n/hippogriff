import { prisma } from "../config/prisma.js";

const publicFields = { id: true, name: true, email: true };

export const findUserByEmail = (email) =>
  prisma.user.findUnique({ where: { email } });

export const createUser = ({ name, email, passwordHash }) =>
  prisma.user.create({
    data: { name, email, passwordHash },
    select: publicFields,
  });
