import cors from "cors";
import express from "express";
import { createApiRouter } from "./routes/index.js";
import { errorHandler, notFound } from "./middlewares/error.js";

export function createApp({ environment = process.env } = {}) {
  const app = express();
  const allowedOrigin = environment.FRONTEND_ORIGIN || "http://localhost:5173";

  app.locals.environment = environment;
  app.use(cors({ origin: allowedOrigin, credentials: true }));
  app.use(express.json({ limit: "256kb" }));
  app.use("/api", createApiRouter());
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
