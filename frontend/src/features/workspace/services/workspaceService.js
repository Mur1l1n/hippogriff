import { http } from "../../../services/http.js";

export function getLabRouters() {
  return http("/workspace/devices");
}

export function runLabRouterCommand(credentials, commandId) {
  return http("/workspace/devices/r1/commands", {
    method: "POST",
    body: JSON.stringify({ ...credentials, commandId }),
  });
}
