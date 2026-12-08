import {
  editSubnetwork,
  listSubnetworks,
  removeSubnetwork,
  saveSubnetwork,
} from "../services/subnetwork.service.js";

export async function list(request, response) {
  response.json(await listSubnetworks(request.user.id));
}

export async function create(request, response) {
  const subnetwork = await saveSubnetwork(
    request.user.id,
    request.validatedBody,
  );
  response.status(201).json(subnetwork);
}

export async function update(request, response) {
  const subnetwork = await editSubnetwork(
    request.params.id,
    request.user.id,
    request.validatedBody,
  );
  response.json(subnetwork);
}

export async function remove(request, response) {
  await removeSubnetwork(request.params.id, request.user.id);
  response.status(204).end();
}
