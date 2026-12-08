export const validateCredentials = ({ name, email, password }, includeName) => {
  if (
    includeName &&
    (typeof name !== "string" ||
      name.trim().length < 1 ||
      name.trim().length > 100)
  ) {
    return "Informe um nome com até 100 caracteres.";
  }
  if (
    typeof email !== "string" ||
    email.trim().length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
  ) {
    return "Informe um e-mail válido.";
  }
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  ) {
    return "A senha deve ter entre 8 e 128 caracteres.";
  }
  return null;
};

const isJsonObject = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

export const validateSubnetwork = (body) => {
  if (
    typeof body?.name !== "string" ||
    body.name.trim().length < 1 ||
    body.name.trim().length > 120
  ) {
    return { error: "Informe um nome de planejamento com até 120 caracteres." };
  }
  if (
    typeof body.ipv4 !== "string" ||
    body.ipv4.length < 7 ||
    body.ipv4.length > 15
  ) {
    return { error: "Informe um endereço IPv4 válido." };
  }
  if (!Number.isInteger(body.cidr) || body.cidr < 0 || body.cidr > 32) {
    return { error: "O CIDR deve ser um número inteiro entre 0 e 32." };
  }
  if (
    !Number.isInteger(body.requiredHosts) ||
    body.requiredHosts < 0 ||
    !isJsonObject(body.result) ||
    !Array.isArray(body.requirements) ||
    !Array.isArray(body.allocations)
  ) {
    return { error: "Os dados do planejamento estão incompletos ou inválidos." };
  }

  return {
    data: {
      name: body.name.trim(),
      ipv4: body.ipv4,
      cidr: body.cidr,
      requiredHosts: body.requiredHosts,
      result: body.result,
      requirements: body.requirements,
      allocations: body.allocations,
    },
  };
};
