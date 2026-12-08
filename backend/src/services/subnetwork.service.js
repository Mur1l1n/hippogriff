import {
  createSubnetwork,
  deleteOwnedSubnetwork,
  findOwnedSubnetwork,
  findSubnetworksByUser,
  updateSubnetwork,
} from "../models/subnetwork.model.js";
import { AppError } from "../utils/app-error.js";

export const listSubnetworks = (userId) => findSubnetworksByUser(userId);

export const saveSubnetwork = (userId, data) =>
  createSubnetwork({ ...data, userId });

export async function editSubnetwork(id, userId, data) {
  const subnetwork = await findOwnedSubnetwork(id, userId);
  if (!subnetwork) throw new AppError("Sub-rede não encontrada.", 404);
  return updateSubnetwork(subnetwork.id, data);
}

export async function removeSubnetwork(id, userId) {
  const result = await deleteOwnedSubnetwork(id, userId);
  if (result.count === 0) throw new AppError("Sub-rede não encontrada.", 404);
}
