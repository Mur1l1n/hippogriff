import { AppError } from "../utils/app-error.js";

export function notFound(_request, _response, next) {
  next(new AppError("Rota não encontrada.", 404));
}

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (error.type === "entity.parse.failed") {
    response.status(400).json({
      status: "error",
      message: "O corpo da requisição não é um JSON válido.",
    });
    return;
  }
  if (error.type === "entity.too.large") {
    response.status(413).json({
      status: "error",
      message: "O conteúdo enviado excede o limite permitido.",
    });
    return;
  }

  let statusCode = error instanceof AppError ? error.statusCode : 500;
  let message =
    error instanceof AppError
      ? error.message
      : "Ocorreu um erro interno no servidor.";

  if (error.code === "P2002") {
    statusCode = 409;
    message = "Este registro já está cadastrado.";
  } else if (error.code === "P2025") {
    statusCode = 404;
    message = "Registro não encontrado.";
  }

  if (statusCode >= 500) console.error(error);
  response.status(statusCode).json({ status: "error", message });
}
