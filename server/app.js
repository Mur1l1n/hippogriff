import cors from "cors";
import express from "express";
import { createApiRouter } from "./routes/index.js";

export function createApp({ prisma, environment = process.env }) {
  const app = express();
  const allowedOrigin = environment.FRONTEND_ORIGIN || "http://localhost:5173";

  app.use(cors({ origin: allowedOrigin, credentials: true }));
  app.use(express.json({ limit: "256kb" }));
  app.use("/api", createApiRouter({ prisma, environment }));

  app.use((error, _request, response, _next) => {
    if (response.headersSent) return;
    if (error.type === "entity.parse.failed") {
      response.status(400).json({ error: "O corpo da requisição não é um JSON válido." });
      return;
    }
    if (error.type === "entity.too.large") {
      response.status(413).json({ error: "O conteúdo enviado excede o limite permitido." });
      return;
    }
    console.error(error);
    response.status(500).json({ error: "Ocorreu um erro interno no servidor." });
  });

  return app;
}
